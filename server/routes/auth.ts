import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { getPool } from '../db';
import { hashPassword, verifyPassword } from '../security';
import {
  auth,
  clearLoginFailures,
  clearSession,
  CoachRow,
  cookies,
  csrfCookie,
  isRateLimited,
  loginKey,
  recordLoginFailure,
  setSession,
} from '../middleware/auth';
import { changePasswordSchema, loginSchema } from '../validators/schemas';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    const username = parsed.success ? parsed.data.username : String(req.body?.username || '').trim().toLowerCase();
    const password = parsed.success ? parsed.data.password : String(req.body?.password || '');
    const key = loginKey(req, username);

    if (isRateLimited(key)) {
      return res
        .status(429)
        .json({ message: 'تعداد تلاش‌های ناموفق بیش از حد مجاز بود؛ ۱۵ دقیقه بعد مجدداً امتحان کنید.' });
    }

    if (!parsed.success) {
      recordLoginFailure(key);
      return res.status(401).json({ message: 'نام کاربری یا رمز عبور اشتباه است.' });
    }

    const [rows] = await (await getPool()).query<CoachRow[]>(
      'SELECT id, username, display_name, password_hash, role, is_active FROM coaches WHERE username = ?',
      [username]
    );
    const coach = rows[0];
    if (!coach || !coach.is_active || !verifyPassword(password, coach.password_hash)) {
      recordLoginFailure(key);
      return res.status(401).json({ message: 'نام کاربری یا رمز عبور اشتباه است.' });
    }

    clearLoginFailures(key);
    const csrfToken = setSession(res, coach);
    res.json({
      coach: { uid: coach.id, username: coach.username, displayName: coach.display_name, role: coach.role },
      csrfToken,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

router.get('/me', auth, (req, res) => {
  const coach = req.coach!;
  const csrf = cookies(req)[csrfCookie] || randomBytes(24).toString('base64url');
  res.json({
    uid: coach.sub,
    username: coach.username,
    displayName: coach.displayName,
    role: coach.role,
    csrfToken: csrf,
  });
});

router.post('/change-password', auth, async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'رمز جدید باید حداقل ۱۲ نویسه باشد.' });
    }
    const { currentPassword, newPassword } = parsed.data;
    const pool = await getPool();
    const [rows] = await pool.query<CoachRow[]>('SELECT password_hash FROM coaches WHERE id = ?', [req.coach!.sub]);
    if (!rows[0] || !verifyPassword(currentPassword, rows[0].password_hash)) {
      return res.status(400).json({ message: 'رمز عبور فعلی صحیح نیست.' });
    }
    await pool.query('UPDATE coaches SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
      hashPassword(newPassword),
      req.coach!.sub,
    ]);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
