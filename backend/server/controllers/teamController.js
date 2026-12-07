import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { getDb } from '../db.js';
import { sendRecruiterInvitation } from '../services/emailService.js';
import { generateToken, generateRefreshToken } from '../middleware/auth.js';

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

export async function writeAuditLog(userId, action, companyId, details = null) {
  try {
    const db = await getDb();
    await db.auditLog.create({
      data: {
        userId,
        action,
        companyId,
        details
      }
    });
  } catch (error) {
    console.error('[AUDIT_LOG] Error writing audit log:', error.message);
  }
}

/**
 * POST /api/company/team/invite
 * Invites a new recruiter to the company.
 * Auth: JWT + requireCompanyAdmin (owner/admin)
 */
export async function inviteTeamMember(req, res) {
  const { email, name, role } = req.body;

  if (!email || !name || !role) {
    return res.status(400).json({ message: 'Email, Name, and Role are required.' });
  }

  if (!['admin', 'recruiter'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role. Must be admin or recruiter.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    return res.status(400).json({ message: 'Invalid email address format.' });
  }

  if (normalizedEmail === req.user.email) {
    return res.status(400).json({ message: 'You cannot invite yourself.' });
  }

  try {
    const db = await getDb();
    const companyId = req.user.companyId;

    // Check if user already exists and belongs to the company
    const existingUser = await db.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existingUser && existingUser.companyId === companyId) {
      return res.status(400).json({ message: 'This user is already a member of your company.' });
    }

    // Check if pending invitation already exists
    const existingInvite = await db.teamInvitation.findFirst({
      where: {
        companyId,
        email: normalizedEmail,
        status: 'pending',
        expiresAt: { gt: new Date() }
      }
    });

    if (existingInvite) {
      return res.status(400).json({ message: 'An invitation is already pending for this email address.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days expiration

    const invitation = await db.teamInvitation.create({
      data: {
        companyId,
        email: normalizedEmail,
        role,
        token,
        invitedBy: req.user.id,
        expiresAt
      }
    });

    const company = await db.company.findUnique({
      where: { id: companyId }
    });

    const inviteLink = `${req.headers.origin || 'http://localhost:5173'}/accept-invitation?token=${token}`;

    // Send branded email
    await sendRecruiterInvitation(invitation, company, req.user, inviteLink);

    // Audit Log
    await writeAuditLog(req.user.id, 'Recruiter Invited', companyId, `Invited ${normalizedEmail} as ${role}`);

    return res.status(201).json({
      message: 'Invitation sent successfully.',
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt
      }
    });

  } catch (error) {
    console.error('[TEAM] Error inviting team member:', error);
    return res.status(500).json({ message: 'Failed to send team invitation.' });
  }
}

/**
 * GET /api/company/team
 * Returns all team members in the company.
 * Auth: JWT + requireRecruiter
 */
export async function getTeamMembers(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user.companyId;

    if (!companyId) {
      return res.status(400).json({ message: 'No company associated with your profile.' });
    }

    const members = await db.user.findMany({
      where: { companyId },
      select: {
        id: true,
        name: true,
        email: true,
        companyRole: true,
        status: true,
        lastLogin: true,
        createdAt: true
      },
      orderBy: { createdAt: 'asc' }
    });

    return res.json(members);
  } catch (error) {
    console.error('[TEAM] Error retrieving team members:', error);
    return res.status(500).json({ message: 'Failed to retrieve team members.' });
  }
}

/**
 * PUT /api/company/team/:userId/role
 * Updates a team member's role.
 * Auth: JWT + requireCompanyAdmin (owner/admin)
 */
export async function updateTeamMemberRole(req, res) {
  const { userId } = req.params;
  const { role } = req.body;

  if (!role || !['owner', 'admin', 'recruiter'].value === false && !['owner', 'admin', 'recruiter'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role. Role must be owner, admin, or recruiter.' });
  }

  try {
    const db = await getDb();
    const companyId = req.user.companyId;
    const callerRole = req.user.companyRole;

    const targetUser = await db.user.findUnique({
      where: { id: userId }
    });

    if (!targetUser || targetUser.companyId !== companyId) {
      return res.status(404).json({ message: 'Team member not found in your company.' });
    }

    // Role verification guards
    if (callerRole === 'admin') {
      if (targetUser.companyRole === 'owner') {
        return res.status(403).json({ message: 'Admins cannot modify the Company Owner\'s role.' });
      }
      if (role === 'owner') {
        return res.status(403).json({ message: 'Only the Company Owner can transfer ownership.' });
      }
    }

    if (role === 'owner') {
      // Transfer Ownership flow:
      // Set current owner (caller) to admin, set target user to owner.
      if (callerRole !== 'owner') {
        return res.status(403).json({ message: 'Only the Company Owner can transfer ownership.' });
      }

      await db.user.update({
        where: { id: req.user.id },
        data: { companyRole: 'admin' }
      });

      await db.user.update({
        where: { id: userId },
        data: { companyRole: 'owner' }
      });

      await writeAuditLog(req.user.id, 'Ownership Transferred', companyId, `Transferred ownership to ${targetUser.email}`);
      return res.json({ message: 'Ownership transferred successfully.' });
    }

    // Standard promotion/demotion
    await db.user.update({
      where: { id: userId },
      data: { companyRole: role }
    });

    await writeAuditLog(req.user.id, 'Role Changed', companyId, `Changed ${targetUser.email} role to ${role}`);
    return res.json({ message: 'Team member role updated successfully.' });

  } catch (error) {
    console.error('[TEAM] Error updating role:', error);
    return res.status(500).json({ message: 'Failed to update team member role.' });
  }
}

/**
 * DELETE /api/company/team/:userId
 * Removes a recruiter from the company (dissociation).
 * Auth: JWT + requireCompanyAdmin (owner/admin)
 */
export async function removeTeamMember(req, res) {
  const { userId } = req.params;

  try {
    const db = await getDb();
    const companyId = req.user.companyId;
    const callerRole = req.user.companyRole;

    const targetUser = await db.user.findUnique({
      where: { id: userId }
    });

    if (!targetUser || targetUser.companyId !== companyId) {
      return res.status(404).json({ message: 'Team member not found in your company.' });
    }

    if (targetUser.companyRole === 'owner') {
      return res.status(403).json({ message: 'The Company Owner cannot be removed.' });
    }

    if (callerRole === 'admin' && targetUser.companyRole === 'admin') {
      return res.status(403).json({ message: 'Admins cannot remove other Admins. Only the Owner can remove admins.' });
    }

    // Dissociate from company instead of deleting record
    await db.user.update({
      where: { id: userId },
      data: {
        company: null,
        companyId: null,
        companyRole: null
      }
    });

    await writeAuditLog(req.user.id, 'Recruiter Removed', companyId, `Removed ${targetUser.email} from the company`);
    return res.json({ message: 'Team member removed successfully.' });

  } catch (error) {
    console.error('[TEAM] Error removing member:', error);
    return res.status(500).json({ message: 'Failed to remove team member.' });
  }
}

/**
 * POST /api/company/team/invitations/:token/accept
 * Verifies token, creates password or updates existing user.
 * Auth: Public
 */
export async function acceptInvitation(req, res) {
  const { token } = req.params;
  const { name, password } = req.body;

  try {
    const db = await getDb();

    const invitation = await db.teamInvitation.findUnique({
      where: { token },
      include: { companyRef: true }
    });

    if (!invitation || invitation.status !== 'pending') {
      return res.status(400).json({ message: 'Invalid, cancelled, or already accepted invitation.' });
    }

    if (new Date() > invitation.expiresAt) {
      await db.teamInvitation.update({
        where: { id: invitation.id },
        data: { status: 'expired' }
      });
      return res.status(400).json({ message: 'This invitation has expired.' });
    }

    const email = invitation.email;
    let user = await db.user.findUnique({
      where: { email }
    });

    if (user) {
      // User exists — verify password to associate
      if (!password) {
        return res.status(400).json({ message: 'Password is required to join with an existing account.' });
      }

      const isValidPassword = user.passwordHash && await bcrypt.compare(password.trim(), user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Incorrect password for the existing account associated with this invitation email.' });
      }

      user = await db.user.update({
        where: { id: user.id },
        data: {
          company: invitation.companyRef.name,
          companyId: invitation.companyId,
          companyRole: invitation.role,
          status: 'active' // reset status if deactivated
        }
      });
    } else {
      // Create new user account
      if (!name || !password) {
        return res.status(400).json({ message: 'Name and password are required for new accounts.' });
      }

      if (!isStrongPassword(password)) {
        return res.status(400).json({ message: 'Password must be 8-64 characters and contain upper/lowercase letters, numbers, and symbols.' });
      }

      const passwordHash = await bcrypt.hash(password.trim(), 12);
      user = await db.user.create({
        data: {
          name: name.trim(),
          email,
          passwordHash,
          role: 'recruiter',
          emailVerified: true,
          status: 'active',
          company: invitation.companyRef.name,
          companyId: invitation.companyId,
          companyRole: invitation.role
        }
      });
    }

    // Accept invitation record
    await db.teamInvitation.update({
      where: { id: invitation.id },
      data: {
        status: 'accepted',
        acceptedAt: new Date()
      }
    });

    // Audit Log
    await writeAuditLog(user.id, 'Invitation Accepted', invitation.companyId, `Accepted invite to join as ${invitation.role}`);

    const accessToken = generateToken(user);
    const refreshToken = generateRefreshToken(user);
    const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await db.refreshToken.create({
      data: { userId: user.id, token: refreshToken, expiresAt: refreshExpiry, revoked: false }
    });

    res.cookie('accessToken', accessToken, buildCookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, buildCookieOptions(7 * 24 * 60 * 60 * 1000));

    return res.json({
      message: 'Invitation accepted successfully.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        companyRole: user.companyRole
      }
    });

  } catch (error) {
    console.error('[TEAM] Error accepting invitation:', error);
    return res.status(500).json({ message: 'Failed to accept invitation.' });
  }
}

/**
 * GET /api/company/team/invitations
 * Returns pending invitations for the company.
 * Auth: JWT + requireCompanyAdmin (owner/admin)
 */
export async function getInvitations(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user.companyId;

    const invitations = await db.teamInvitation.findMany({
      where: {
        companyId,
        status: 'pending',
        expiresAt: { gt: new Date() }
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        expiresAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json(invitations);
  } catch (error) {
    console.error('[TEAM] Error retrieving invitations:', error);
    return res.status(500).json({ message: 'Failed to retrieve pending invitations.' });
  }
}

/**
 * DELETE /api/company/team/invitations/:id
 * Cancels a pending invitation.
 * Auth: JWT + requireCompanyAdmin (owner/admin)
 */
export async function cancelInvitation(req, res) {
  const { id } = req.params;

  try {
    const db = await getDb();
    const companyId = req.user.companyId;

    const invitation = await db.teamInvitation.findFirst({
      where: { id, companyId }
    });

    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found.' });
    }

    await db.teamInvitation.update({
      where: { id },
      data: { status: 'cancelled' }
    });

    return res.json({ message: 'Invitation cancelled successfully.' });
  } catch (error) {
    console.error('[TEAM] Error cancelling invitation:', error);
    return res.status(500).json({ message: 'Failed to cancel invitation.' });
  }
}

export async function getInvitationByToken(req, res) {
  const { token } = req.params;
  try {
    const db = await getDb();
    const invitation = await db.teamInvitation.findUnique({
      where: { token },
      include: { companyRef: { select: { name: true, logo: true } } }
    });
    if (!invitation || invitation.status !== 'pending' || new Date() > invitation.expiresAt) {
      return res.status(404).json({ message: 'Invitation not found, expired, or already accepted.' });
    }
    const userExists = await db.user.findUnique({ where: { email: invitation.email } });
    return res.json({
      ...invitation,
      accountExists: !!userExists
    });
  } catch (error) {
    console.error('[TEAM] Error fetching invitation by token:', error);
    return res.status(500).json({ message: 'Failed to retrieve invitation details.' });
  }
}

/**
 * PUT /api/company/team/:userId/status
 * Updates a team member's status (active vs deactivated).
 * Auth: JWT + requireCompanyAdmin (owner/admin)
 */
export async function updateTeamMemberStatus(req, res) {
  const { userId } = req.params;
  const { status } = req.body;

  if (!status || !['active', 'deactivated'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status. Status must be active or deactivated.' });
  }

  try {
    const db = await getDb();
    const companyId = req.user.companyId;
    const callerRole = req.user.companyRole;

    const targetUser = await db.user.findUnique({
      where: { id: userId }
    });

    if (!targetUser || targetUser.companyId !== companyId) {
      return res.status(404).json({ message: 'Team member not found in your company.' });
    }

    if (targetUser.companyRole === 'owner') {
      return res.status(403).json({ message: "The Company Owner's status cannot be modified." });
    }

    if (callerRole === 'admin' && targetUser.companyRole === 'admin') {
      return res.status(403).json({ message: "Admins cannot modify another Admin's status." });
    }

    await db.user.update({
      where: { id: userId },
      data: { status }
    });

    await writeAuditLog(req.user.id, 'Status Changed', companyId, `${status === 'active' ? 'Activated' : 'Deactivated'} ${targetUser.email}`);
    return res.json({ message: `Team member status updated to ${status} successfully.` });

  } catch (error) {
    console.error('[TEAM] Error updating status:', error);
    return res.status(500).json({ message: 'Failed to update team member status.' });
  }
}


