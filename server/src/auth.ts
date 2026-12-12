import type { CookieOptions, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Admin } from './models.js';

export const COOKIE_NAME = 'portfolio_admin';

export interface AdminRequest extends Request {
  admin?: { id: string; email: string; tokenVersion: number };
}

export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be set to a long random value (see server/.env.example)');
  }
  return secret;
}

export function signAdminToken(admin: { id: string; email: string; tokenVersion?: number }): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];
  return jwt.sign(
    { sub: admin.id, email: admin.email, role: 'admin', tv: admin.tokenVersion ?? 0 },
    jwtSecret(),
    { expiresIn },
  );
}

export function cookieOptions(): CookieOptions {
  const prod = process.env.NODE_ENV === 'production';
  // All-in-one deployment (Vercel: client + API on one domain) is same-site,
  // so SameSite=Lax is correct and safest. Split deployment (client and API on
  // different domains) needs SameSite=None + Secure — set COOKIE_SAME_SITE=none.
  const configured = (process.env.COOKIE_SAME_SITE || '').toLowerCase();
  const sameSite: CookieOptions['sameSite'] =
    configured === 'none' || configured === 'strict' || configured === 'lax'
      ? configured
      : prod && !process.env.VERCEL
        ? 'none'
        : 'lax';
  return {
    httpOnly: true,
    secure: prod,
    sameSite,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Express middleware: requires a valid admin JWT in the HttpOnly cookie.
 * The token's version (tv claim) must match the admin's current tokenVersion
 * in MongoDB — changing/resetting the password bumps the version, which
 * immediately signs out every other session holding an older token.
 * Tokens issued before token versioning existed have no tv claim and are
 * treated as version 0, matching pre-existing admin documents.
 */
export async function requireAdmin(req: AdminRequest, res: Response, next: NextFunction): Promise<void> {
  const token = (req.cookies as Record<string, string> | undefined)?.[COOKIE_NAME];
  if (!token) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  try {
    const payload = jwt.verify(token, jwtSecret()) as jwt.JwtPayload;
    if (payload.role !== 'admin' || !payload.sub) throw new Error('bad role');
    const id = String(payload.sub);
    if (!mongoose.Types.ObjectId.isValid(id)) throw new Error('bad subject');
    const admin = await Admin.findById(id).select('email tokenVersion').lean();
    if (!admin) throw new Error('unknown admin');
    const tokenVersion = typeof payload.tv === 'number' ? payload.tv : 0;
    if (tokenVersion !== (admin.tokenVersion ?? 0)) throw new Error('stale token version');
    req.admin = { id, email: admin.email, tokenVersion };
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }
}
