import { Router } from 'express';
import { getPool } from '../db';
import { auth, headCoachOnly } from '../middleware/auth';
import { fetchAllAthletesNormalized, upsertAthlete } from '../repositories/athleteRepo';
import { athleteSchema, syncAthletesSchema } from '../validators/schemas';

const router = Router();

router.get('/', auth, async (_req, res, next) => {
  try {
    const pool = await getPool();
    const athletes = await fetchAllAthletesNormalized(pool);
    res.json(athletes);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', auth, async (req, res, next) => {
  let conn;
  try {
    const parsed = athleteSchema.safeParse(req.body);
    if (!parsed.success || parsed.data.id !== req.params.id) {
      return res.status(400).json({ message: 'اطلاعات ارسالی ورزشکار نامعتبر است.' });
    }
    const pool = await getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();
    await upsertAthlete(conn, parsed.data, req.coach!.sub);
    await conn.commit();
    res.json({ ok: true });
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

router.post('/sync', auth, async (req, res, next) => {
  let conn;
  try {
    const parsed = syncAthletesSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'فهرست ورزشکاران نامعتبر است.' });
    }

    const { athletes } = parsed.data;
    const pool = await getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();

    for (const athlete of athletes) {
      await upsertAthlete(conn, athlete, req.coach!.sub);
    }

    await conn.commit();
    res.json({ ok: true, count: athletes.length });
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

router.delete('/:id', auth, headCoachOnly, async (req, res, next) => {
  try {
    await (await getPool()).query('DELETE FROM athletes WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
