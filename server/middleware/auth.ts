import { NextFunction, Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import { getPool } from '../db';
import { signToken, TokenPayload, verifyToken } from '../security';

declare global {
  namespace Express {
    interface Request {
      coach?: TokenPayload;
    }
  }
}

export type CoachRow = {
  id: string;
  username: string;
  display_name: string;
  password_hash: string;
  role: 'coach' | 'head_coach';
  is_active: number | boolean;
};

export const sessionCookie = 'boxjavan_session';
export const csrfCookie = 'boxjavan_csrf';
export const sessionSeconds = 60 * 60 * 12; // 12 hours
export const secureCookies =
  process.env.COOKIE_SECURE === 'true' ||
  (process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false');

export function getJwtSecret(): string {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (secret.length < 32) {
    throw new Error('JWT_SECRET باید حداقل ۳۲ نویسه باشد. لطفاً متغیر JWT_SECRET را در فایل .env تنظیم نمایید.');
  }
  return secret;
}

export function cookies(req: Request): Record<string, string> {
  const result: Record<string, string> = {};
  for (const item of (req.headers.cookie || '').split(';')) {
    const separator = item.indexOf('=');
    if (separator < 1) continue;
    try {
      result[decodeURIComponent(item.slice(0, separator).trim())] = decodeURIComponent(
        item.slice(separator + 1).trim()
      );
    } catch {
      // Ignore malformed cookies
    }
  }
  return result;
}

export function makeCookie(name: string, value: string, options: { httpOnly?: boolean; maxAge?: number } = {}) {
  const attributes = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'SameSite=Lax'];
  if (options.httpOnly) attributes.push('HttpOnly');
  if (secureCookies) attributes.push('Secure');
  if (options.maxAge !== undefined) attributes.push(`Max-Age=${options.maxAge}`);
  return attributes.join('; ');
}

export function setSession(res: Response, coach: CoachRow): string {
  const token = signToken(
    { sub: coach.id, username: coach.username, displayName: coach.display_name, role: coach.role },
    getJwtSecret()
  );
  const csrfToken = randomBytes(24).toString('base64url');
  res.setHeader('Set-Cookie', [
    makeCookie(sessionCookie, token, { httpOnly: true, maxAge: sessionSeconds }),
    makeCookie(csrfCookie, csrfToken, { maxAge: sessionSeconds }),
  ]);
  return csrfToken;
}

export function clearSession(res: Response): void {
  res.setHeader('Set-Cookie', [
    makeCookie(sessionCookie, '', { httpOnly: true, maxAge: 0 }),
    makeCookie(csrfCookie, '', { maxAge: 0 }),
  ]);
}

// Login Rate Limiter
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function loginKey(req: Request, username: string) {
  return `${req.ip || 'unknown'}:${username}`;
}

export function isRateLimited(key: string) {
  const item = loginAttempts.get(key);
  if (!item || item.resetAt < Date.now()) {
    loginAttempts.delete(key);
    return false;
  }
  return item.count >= 5;
}

export function recordLoginFailure(key: string) {
  const current = loginAttempts.get(key);
  loginAttempts.set(
    key,
    !current || current.resetAt < Date.now()
      ? { count: 1, resetAt: Date.now() + 15 * 60_000 }
      : { ...current, count: current.count + 1 }
  );
}

export function clearLoginFailures(key: string) {
  loginAttempts.delete(key);
}

setInterval(() => {
  const now = Date.now();
  for (const [key, val] of loginAttempts.entries()) {
    if (val.resetAt < now) loginAttempts.delete(key);
  }
}, 15 * 60_000).unref();

// Security Headers Middleware
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (secureCookies) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

// Multi-Origin CORS Middleware
const rawAllowedOrigins = (process.env.APP_ORIGIN || '')
  .split(',')
  .map(o => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

export function corsMiddleware(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  const isAllowed =
    rawAllowedOrigins.includes('*') ||
    (rawAllowedOrigins.length === 0 && process.env.NODE_ENV !== 'production') ||
    (origin && rawAllowedOrigins.includes(origin.replace(/\/$/, '')));

  if (origin && isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
}

// CSRF Validation Middleware
export function csrfMiddleware(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.path === '/api/auth/login') {
    return next();
  }
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return next();
  }
  const csrf = cookies(req)[csrfCookie];
  const clientToken = req.headers['x-csrf-token'];
  if (!csrf || clientToken !== csrf) {
    return res.status(403).json({ message: 'درخواست امنیتی معتبر نیست؛ صفحه را تازه کنید یا دوباره وارد شوید.' });
  }
  next();
}

// JWT Authentication Middleware
export async function auth(req: Request, res: Response, next: NextFunction) {
  try {
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, '').trim();
    const token = bearer || cookies(req)[sessionCookie];
    const payload = token ? verifyToken(token, getJwtSecret()) : null;
    if (!payload) {
      return res.status(401).json({ message: 'نشست کاربری نامعتبر یا منقضی شده است؛ لطفاً دوباره وارد شوید.' });
    }
    const [rows] = await (await getPool()).query<CoachRow[]>(
      'SELECT id, username, display_name, password_hash, role, is_active FROM coaches WHERE id = ?',
      [payload.sub]
    );
    const coach = rows[0];
    if (!coach || !coach.is_active) {
      return res.status(401).json({ message: 'حساب مربی غیرفعال شده است.' });
    }
    req.coach = {
      sub: coach.id,
      username: coach.username,
      displayName: coach.display_name,
      role: coach.role,
      exp: payload.exp,
    };
    next();
  } catch (error) {
    next(error);
  }
}

// Role Guard: Head Coach Only
export function headCoachOnly(req: Request, res: Response, next: NextFunction) {
  if (req.coach?.role !== 'head_coach') {
    return res.status(403).json({ message: 'این عملیات فقط برای سرمربی مجاز است.' });
  }
  next();
}
