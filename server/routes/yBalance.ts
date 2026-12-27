import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { getPool } from '../db';
import { evaluateYBalance } from '../riskEngine';
import { auth } from '../middleware/auth';
import { fetchYBalanceNormalized, insertYBalanceNormalized } from '../repositories/yBalanceRepo';
import { createYBalanceSchema } from '../validators/schemas';

const router = Router();

router.get('/', auth, async (req, res, next) => {
  try {
    const athleteId = typeof req.query.athleteId === 'string' ? req.query.athleteId.trim() : '';
    const pool = await getPool();
    const records = await fetchYBalanceNormalized(pool, athleteId || undefined);
    res.json(records);
  } catch (error) {
    next(error);
  }
});

router.post('/', auth, async (req, res, next) => {
  let conn;
  try {
    const parsed = createYBalanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'مقادیر اندازه‌گیری Y-Balance معتبر نیستند.' });
    }

    const { athleteId, date, notes, ...nums } = parsed.data;
    const pool = await getPool();
    const [athRows] = await pool.query<Array<{ id: string }>>('SELECT id FROM athletes WHERE id = ?', [athleteId]);
    if (!athRows[0]) {
      return res.status(404).json({ message: 'ورزشکار مورد نظر در دیتابیس یافت نشد.' });
    }

    const computed = evaluateYBalance(nums);
    const id = `ybt-${randomUUID()}`;
    const resolvedDate = date || new Date().toISOString().slice(0, 10);

    conn = await pool.getConnection();
    await conn.beginTransaction();
    await insertYBalanceNormalized(conn, {
      id,
      athleteId,
      category: 'biomechanics',
      date: resolvedDate,
      ...nums,
      compositeRightPct: computed.compositeRightPct,
      compositeLeftPct: computed.compositeLeftPct,
      anteriorAsymmetryCm: computed.anteriorAsymmetryCm,
      posteromedialAsymmetryCm: computed.posteromedialAsymmetryCm,
      posterolateralAsymmetryCm: computed.posterolateralAsymmetryCm,
      riskLevel: computed.riskLevel,
      notes,
      flags: computed.flags,
      createdBy: req.coach!.sub,
    });
    await conn.commit();

    res.status(201).json({
      id,
      athleteId,
      category: 'biomechanics',
      ...nums,
      date: resolvedDate,
      notes,
      compositeRightPct: computed.compositeRightPct,
      compositeLeftPct: computed.compositeLeftPct,
      anteriorAsymmetryCm: computed.anteriorAsymmetryCm,
      posteromedialAsymmetryCm: computed.posteromedialAsymmetryCm,
      posterolateralAsymmetryCm: computed.posterolateralAsymmetryCm,
      riskLevel: computed.riskLevel,
      flags: computed.flags,
    });
  } catch (error) {
    if (conn) {
      try {
        await conn.rollback();
      } catch {
        // ignore rollback error
      }
    }
    next(error);
  } finally {
    if (conn) conn.release();
  }
});

export default router;
