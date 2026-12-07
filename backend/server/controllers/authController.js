import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { getDb } from '../db.js';
import { generateToken, generateRefreshToken, JWT_REFRESH_SECRET } from '../middleware/auth.js';

/**
 * Generate a URL-friendly slug from a company name.
 * Used during recruiter registration to auto-create a company.
 */
function generateSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function isStrongPassword(password) {
  const minLength = 8;
  const maxLength = 64;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  return password.length >= minLength && password.length <= maxLength && hasUpper && hasLower && hasNumber && hasSpecial;
}

function buildCookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge
  };
}

async function storeRefreshToken(userId, token, expiresAt) {
  const db = await getDb();
  return db.refreshToken.create({
    data: { userId, token, expiresAt, revoked: false }
  });
}

async function revokeRefreshToken(token) {
  const db = await getDb();
  return db.refreshToken.updateMany({
    where: { token },
    data: { revoked: true }
  });
}

async function revokeAllUserRefreshTokens(userId) {
  const db = await getDb();
  return db.refreshToken.updateMany({
    where: { userId },
    data: { revoked: true }
  });
}

async function validateRefreshToken(token) {
  const db = await getDb();
  return db.refreshToken.findFirst({
    where: {
      token,
      revoked: false,
      expiresAt: { gt: new Date() }
    },
    include: { user: true }
  });
}

export async function register(req, res) {
  const { name, email, password, role, company, jobTitle, currentRole, experience } = req.body;

  if (role === 'recruiter') {
    return res.status(403).json({ message: 'Recruiter registration is disabled. Please contact the system administrator.' });
  }

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'All fields are required. Name, email, password, and role are required.' });
  }

  if (!['recruiter', 'candidate'].includes(role)) {
    return res.status(400).json({ message: "Invalid role. Role must be 'recruiter' or 'candidate'." });
  }

  if (!isStrongPassword(password)) {
    return res.status(400).json({ message: 'Password must be 8-64 characters and contain upper/lowercase letters, numbers, and symbols.' });
  }

  try {
    const db = await getDb();
    const existingUser = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Phase 1: Auto-create Company when recruiter registers with a company name
    let companyId = null;
    let companyRole = null;
    const companyName = company?.trim() || null;

    if (role === 'recruiter' && companyName) {
      const slug = generateSlug(companyName);
      // Check if company with this slug already exists
      let existingCompany = await db.company.findUnique({ where: { slug } });

      if (!existingCompany) {
        existingCompany = await db.company.create({
          data: {
            name: companyName,
            slug,
            status: 'active'
          }
        });
        console.log(`[AUTH] Created new company: "${companyName}" (slug: ${slug}, id: ${existingCompany.id})`);
      }

      companyId = existingCompany.id;
      companyRole = 'owner'; // First registrant becomes owner
    }

    const newUser = await db.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash,
        role,
        emailVerified: true,
        status: 'active',
        company: companyName,                                    // @deprecated text field — kept for backward compat
        companyId,                                                // New FK to Company
        companyRole,                                              // Company-level role
        jobTitle: role === 'recruiter' ? jobTitle?.trim() ?? null : null,
        currentRole: role === 'candidate' ? currentRole?.trim() ?? null : null,
        experience: role === 'candidate' ? experience?.trim() ?? null : null
      }
    });

    const accessToken = generateToken(newUser);
    const refreshToken = generateRefreshToken(newUser);
    const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await storeRefreshToken(newUser.id, refreshToken, refreshExpiry);

    res.cookie('accessToken', accessToken, buildCookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, buildCookieOptions(7 * 24 * 60 * 60 * 1000));

    return res.status(201).json({
      message: 'Registration successful! You are now logged in.',
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        companyId: newUser.companyId || null,
        companyRole: newUser.companyRole || null
      }
    });
  } catch (error) {
    console.error('Error registering user:', error);
    return res.status(500).json({ message: 'Unable to complete registration at this time.' });
  }
}

export async function verifyEmail(req, res) {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ message: 'Verification token is required.' });
  }

  try {
    const db = await getDb();
    const user = await db.user.findFirst({ where: { verificationToken: token } });
    if (!user) {
      return res.status(400).json({ message: 'Invalid verification token.' });
    }

    if (!user.verificationTokenExpires || new Date() > user.verificationTokenExpires) {
      return res.status(400).json({ message: 'Verification link has expired. Please request a new one.' });
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        status: 'active',
        verificationToken: null,
        verificationTokenExpires: null
      }
    });

    return res.json({ message: 'Email verified successfully! You can now sign in.' });
  } catch (error) {
    console.error('Error verifying email:', error);
    return res.status(500).json({ message: 'Unable to verify email. Please try again later.' });
  }
}

export async function login(req, res) {
  const { email, password, rememberMe } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const db = await getDb();
    const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.status === 'deactivated') {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact your company administrator.' });
    }

    if (user.lockUntil && new Date() < user.lockUntil) {
      return res.status(403).json({ message: 'Account is temporarily locked due to too many failed attempts. Try again later.' });
    }

    const isValidPassword = user.passwordHash && await bcrypt.compare(password.trim(), user.passwordHash);
    if (!isValidPassword) {
      const updatedAttempts = (user.failedLoginAttempts ?? 0) + 1;
      const lockUntil = updatedAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
      await db.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: updatedAttempts,
          status: lockUntil ? 'locked' : user.status,
          lockUntil
        }
      });

      if (lockUntil) {
        return res.status(403).json({ message: 'Too many failed attempts. Account locked for 15 minutes.' });
      }

      return res.status(401).json({ message: 'Invalid credentials' });
    }

    await db.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, status: 'active', lockUntil: null, lastLogin: new Date() }
    });

    const accessToken = generateToken(user);
    const refreshToken = generateRefreshToken(user);
    await storeRefreshToken(user.id, refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    res.cookie('accessToken', accessToken, buildCookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, buildCookieOptions(rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000));

    return res.json({
      message: 'Login successful!',
      token: accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        assessment_type: user.assessmentType ?? null,
        assessment_status: user.assessmentStatus ?? null,
        pipeline_stage: user.pipelineStage ?? null,
        assigned_assessment_id: user.assignedAssessmentId ?? null,
        companyId: user.companyId || null,
        companyRole: user.companyRole || null
      }
    });
  } catch (error) {
    console.error('Error logging in:', error);
    return res.status(500).json({ message: 'Unable to authenticate at this time.' });
  }
}

export async function refresh(req, res) {
  const { refreshToken } = req.cookies;
  if (!refreshToken) {
    return res.status(401).json({ message: 'Refresh token not found.' });
  }

  try {
    const payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    const record = await validateRefreshToken(refreshToken);
    if (!record || record.userId !== payload.id) {
      return res.status(403).json({ message: 'Invalid refresh token or session revoked.' });
    }

    const accessToken = generateToken(record.user);
    await revokeRefreshToken(refreshToken);

    const newRefreshToken = generateRefreshToken(record.user);
    await storeRefreshToken(record.user.id, newRefreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    res.cookie('accessToken', accessToken, buildCookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', newRefreshToken, buildCookieOptions(7 * 24 * 60 * 60 * 1000));

    return res.json({ message: 'Token refreshed successfully.' });
  } catch (error) {
    console.error('Error refreshing token:', error);
    return res.status(403).json({ message: 'Invalid refresh token.' });
  }
}

export async function logout(req, res) {
  try {
    const { refreshToken } = req.cookies;
    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }

    res.clearCookie('accessToken', { httpOnly: true, sameSite: 'lax' });
    res.clearCookie('refreshToken', { httpOnly: true, sameSite: 'lax' });
    return res.json({ message: 'Logged out successfully.' });
  } catch (error) {
    console.error('Error logging out:', error);
    return res.status(500).json({ message: 'Unable to log out.' });
  }
}

export async function forgotPassword(req, res) {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required.' });

  try {
    const db = await getDb();
    const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user) {
      return res.json({ message: 'If an account exists, a password reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);

    await db.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpires }
    });

    console.log(`\n[MOCK EMAIL] To: ${user.email}`);
    console.log(`Reset password link: http://localhost:5176/reset-password?token=${resetToken}\n`);

    return res.json({ message: 'If an account exists, a password reset link has been sent.' });
  } catch (error) {
    console.error('Error handling forgot password:', error);
    return res.status(500).json({ message: 'Unable to process password reset request.' });
  }
}

export async function resetPassword(req, res) {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) return res.status(400).json({ message: 'Token and new password are required.' });
  if (!isStrongPassword(newPassword)) return res.status(400).json({ message: 'Password does not meet strength requirements.' });

  try {
    const db = await getDb();
    const user = await db.user.findFirst({
      where: {
        resetToken: token,
        resetTokenExpires: { gt: new Date() }
      }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired password reset token.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await revokeAllUserRefreshTokens(user.id);

    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpires: null
      }
    });

    return res.json({ message: 'Password has been reset successfully. Please sign in.' });
  } catch (error) {
    console.error('Error resetting password:', error);
    return res.status(500).json({ message: 'Unable to reset password.' });
  }
}

export async function googleLogin(req, res) {
  const { email, role } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required for Google Login.' });

  try {
    const db = await getDb();
    let user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    const userRole = ['candidate', 'recruiter'].includes(role) ? role : 'candidate';

    if (!user) {
      user = await db.user.create({
        data: {
          name: email.split('@')[0],
          email: email.trim().toLowerCase(),
          passwordHash: null,
          role: userRole,
          emailVerified: true,
          status: 'active'
        }
      });
    } else if (!user.emailVerified) {
      await db.user.update({
        where: { id: user.id },
        data: { emailVerified: true, status: 'active' }
      });
    }

    const accessToken = generateToken(user);
    const refreshToken = generateRefreshToken(user);
    await storeRefreshToken(user.id, refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    res.cookie('accessToken', accessToken, buildCookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, buildCookieOptions(7 * 24 * 60 * 60 * 1000));

    return res.json({
      message: 'Google Login successful!',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Error during Google login:', error);
    return res.status(500).json({ message: 'Unable to complete Google sign-in.' });
  }
}

export async function getProfile(req, res) {
  try {
    const db = await getDb();
    const user = await db.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        status: true,
        assessmentType: true,
        assessmentStatus: true,
        pipelineStage: true,
        assignedAssessmentId: true,
        companyId: true,
        companyRole: true,
        companyRef: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            brandColor: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'Requested resource not found.' });
    }

    return res.json(user);
  } catch (error) {
    console.error('Error getting profile:', error);
    return res.status(500).json({ message: 'Unable to load profile at this time.' });
  }
}
