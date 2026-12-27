import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { getPool } from '../db';
import { hashPassword } from '../security';
import { auth, headCoachOnly } from '../middleware/auth';
import { hasMysqlCode } from '../middleware/errorHandler';
import { createCoachSchema, updateCoachSchema } from '../validators/schemas';

const router = Router();

router.get('/', auth, headCoachOnly, async (_req, res, next) => {
  try {
    const [rows] = await (await getPool()).query<
      Array<{ id: string; username: string; display_name: string; role: string; is_active: number; created_at: string }>
    >('SELECT id, username, display_name, role, is_active, created_at FROM coaches ORDER BY created_at ASC');
    res.json(
      rows.map(row => ({
        id: row.id,
        username: row.username,
        displayName: row.display_name,
        role: row.role,
        isActive: Boolean(row.is_active),
        createdAt: row.created_at,
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.post('/', auth, headCoachOnly, async (req, res, next) => {
  try {
    const parsed = createCoachSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'نام کاربری، نام نمایشی یا رمز معتبر نیست (رمز حداقل ۱۲ کاراکتر).' });
    }
    const { username, displayName, password, role } = parsed.data;
    await (await getPool()).query(
      'INSERT INTO coaches (id, username, display_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, TRUE)',
      [randomUUID(), username, displayName, hashPassword(password), role]
    );
    res.status(201).json({ ok: true });
  } catch (error: unknown) {
    if (hasMysqlCode(error, 'ER_DUP_ENTRY')) {
      return res.status(409).json({ message: 'این نام کاربری قبلاً در سامانه ثبت شده است.' });
    }
    next(error);
  }
});

router.patch('/:id', auth, headCoachOnly, async (req, res, next) => {
  try {
    if (req.params.id === req.coach!.sub && (req.body?.isActive === false || req.body?.role === 'coach')) {
      return res.status(400).json({ message: 'نمی‌توانید حساب کاربری خودتان را غیرفعال یا نقشتان را تنزل دهید.' });
    }
    const parsed = updateCoachSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'نام نمایشی معتبر الزامی است.' });
    }
    const { displayName, role, isActive } = parsed.data;
    const [result] = await (await getPool()).query<{ affectedRows: number }>(
      'UPDATE coaches SET display_name = ?, role = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [displayName, role, isActive, req.params.id]
    );
    if (result.affectedRows !== 1) {
      return res.status(404).json({ message: 'حساب مربی یافت نشد.' });
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
