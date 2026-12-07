import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';

export const JWT_SECRET = process.env.JWT_SECRET || 'talentai_super_secret_key_1234';
export const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'talentai_super_refresh_key_5678';

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each IP to 20 requests per `window` to prevent massive brute force
  message: { message: 'Too many requests from this IP. Try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export function authenticateToken(req, res, next) {
  // Check cookies first
  let token = req.cookies?.accessToken;
  // Fallback to Authorization header if cookies are not used (e.g. mobile app or legacy)
  if (!token) {
    const authHeader = req.headers['authorization'];
    token = authHeader && authHeader.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Session expired. Please login again.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).json({ message: "Session expired. Please login again.", code: 'TOKEN_EXPIRED' });
    }
    req.user = user;
    next();
  });
}

export function requireRecruiter(req, res, next) {
  if (!req.user || req.user.role !== 'recruiter') {
    return res.status(403).json({ message: "You don't have permission to perform this action. Recruiter access required." });
  }
  next();
}

/**
 * requireCompanyMember — Middleware to verify the authenticated user belongs to a company.
 * Must be used AFTER authenticateToken. Does not replace requireRecruiter.
 * 
 * Checks:
 * 1. User is authenticated (req.user exists)
 * 2. User has a companyId in their JWT payload
 * 3. Attaches req.companyId for downstream use
 * 
 * If the user has no companyId (e.g., legacy users not yet migrated), 
 * the request is allowed through but req.companyId will be null.
 * This is a soft guard for backward compatibility during migration.
 */
export function requireCompanyMember(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  // Attach companyId from JWT for downstream controller use
  req.companyId = req.user.companyId || null;

  // Soft guard: allow users without companyId for backward compatibility
  // Once all users are migrated, this can be made strict:
  // if (!req.companyId) {
  //   return res.status(403).json({ message: 'You must belong to a company to perform this action.' });
  // }

  next();
}

/**
 * requireCompanyAdmin — Stricter guard requiring company owner/admin role.
 * Use for company settings management.
 */
export function requireCompanyAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  if (!req.user.companyId) {
    return res.status(403).json({ message: 'You must belong to a company to perform this action.' });
  }

  const companyRole = req.user.companyRole || 'recruiter';
  if (!['owner', 'admin'].includes(companyRole)) {
    return res.status(403).json({ message: 'Company admin access required.' });
  }

  req.companyId = req.user.companyId;
  next();
}

/**
 * Generate a short-lived access JWT token.
 * Phase 1: Now includes companyId and companyRole for multi-tenant support.
 */
export function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId || null,
      companyRole: user.companyRole || null
    },
    JWT_SECRET,
    { expiresIn: '15m' }
  );
}

export function generateRefreshToken(user) {
  return jwt.sign(
    { id: user.id, salt: Math.random().toString() },
    JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
}
