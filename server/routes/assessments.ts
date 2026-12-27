import { Router } from 'express';
import { randomBytes, randomUUID } from 'node:crypto';
import { getPool, MysqlRow } from '../db';
import { calculateBMI, evaluateRisk, RiskData } from '../riskEngine';
import { auth, headCoachOnly } from '../middleware/auth';
import { hydrateAssessments, insertAssessmentNormalized } from '../repositories/assessmentRepo';
import { createHealthAssessmentSchema, reviewHealthAssessmentSchema } from '../validators/schemas';

function generateTrackingCode(): string {
  const year = new Date().getFullYear();
  const token = randomBytes(3).toString('hex').toUpperCase();
  return `PQ-${year}-${token}`;
}

const router = Router();

router.get('/', auth, async (req, res, next) => {
  try {
    const riskLevel = typeof req.query.riskLevel === 'string' ? req.query.riskLevel : 'ALL';
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const athleteId = typeof req.query.athleteId === 'string' ? req.query.athleteId.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    const where: string[] = ['1=1'];
    const params: unknown[] = [];

    if (['GREEN', 'YELLOW', 'RED'].includes(riskLevel)) {
      where.push('risk_level = ?');
      params.push(riskLevel);
    }
    if (['PENDING', 'APPROVED', 'REFERRAL_NEEDED', 'CONDITIONAL'].includes(status)) {
      where.push('status = ?');
      params.push(status);
    }
    if (athleteId) {
      where.push('athlete_id = ?');
      params.push(athleteId);
    }
    if (search) {
      const like = `%${search}%`;
      where.push('(LOWER(full_name) LIKE ? OR LOWER(phone) LIKE ? OR LOWER(COALESCE(tracking_code, \'\')) LIKE ?)');
      params.push(like, like, like);
    }

    const pool = await getPool();
    const [rows] = await pool.query<MysqlRow[]>(
      `SELECT *
       FROM assessments
       WHERE ${where.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    );

    const items = await hydrateAssessments(pool, rows);

    const [statRows] = await pool.query<
      Array<{ total: number; highRisk: number; moderateRisk: number; lowRisk: number; pendingReviews: number }>
    >(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN risk_level = 'RED' THEN 1 ELSE 0 END) AS highRisk,
        SUM(CASE WHEN risk_level = 'YELLOW' THEN 1 ELSE 0 END) AS moderateRisk,
        SUM(CASE WHEN risk_level = 'GREEN' THEN 1 ELSE 0 END) AS lowRisk,
        SUM(CASE WHEN status IN ('PENDING', 'REFERRAL_NEEDED') THEN 1 ELSE 0 END) AS pendingReviews
       FROM assessments`
    );

    const s = statRows[0] || { total: 0, highRisk: 0, moderateRisk: 0, lowRisk: 0, pendingReviews: 0 };
    res.json({
      items,
      stats: {
        total: Number(s.total || 0),
        highRisk: Number(s.highRisk || 0),
        moderateRisk: Number(s.moderateRisk || 0),
        lowRisk: Number(s.lowRisk || 0),
        pendingReviews: Number(s.pendingReviews || 0),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', auth, async (req, res, next) => {
  try {
    const pool = await getPool();
    const [rows] = await pool.query<MysqlRow[]>('SELECT * FROM assessments WHERE id = ?', [req.params.id]);
    if (!rows[0]) {
      return res.status(404).json({ message: 'پرونده غربالگری سلامت یافت نشد.' });
    }
    const [item] = await hydrateAssessments(pool, rows);
    res.json(item);
  } catch (error) {
    next(error);
  }
});

router.post('/', auth, async (req, res, next) => {
  let conn;
  try {
    const parsed = createHealthAssessmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'اطلاعات ارسالی معتبر نیست.' });
    }

    const data = parsed.data;
    const athleteId = data.athleteId ? data.athleteId : null;
    const pool = await getPool();
    if (athleteId) {
      const [athRows] = await pool.query<Array<{ id: string }>>('SELECT id FROM athletes WHERE id = ?', [athleteId]);
      if (!athRows[0]) {
        return res.status(400).json({ message: 'ورزشکار انتخاب‌شده در سامانه یافت نشد.' });
      }
    }

    const medications = data.medications.filter(m => m.name);
    const riskPayload: RiskData = {
      parq: data.parq,
      medicalConditions: data.medicalConditions,
      injuries: {
        affectedAreas: Array.isArray(data.injuries.affectedAreas) ? data.injuries.affectedAreas.map(String) : [],
        hasSymptoms: Boolean(data.injuries.hasSymptoms),
      },
      surgeries: {
        hadSurgery: Boolean(data.surgeries.hadSurgery),
        surgeryType: typeof data.surgeries.surgeryType === 'string' ? data.surgeries.surgeryType : '',
        surgeryDate: typeof data.surgeries.surgeryDate === 'string' ? data.surgeries.surgeryDate : '',
      },
      medications,
    };

    const bmiResult = calculateBMI(data.personal.weight, data.personal.height);
    const riskResult = evaluateRisk(riskPayload);
    const id = `parq-${randomUUID()}`;
    const trackingCode = generateTrackingCode();
    const initialStatus: 'PENDING' | 'APPROVED' | 'REFERRAL_NEEDED' | 'CONDITIONAL' =
      riskResult.riskLevel === 'RED' ? 'REFERRAL_NEEDED' : 'PENDING';

    conn = await pool.getConnection();
    await conn.beginTransaction();
    await insertAssessmentNormalized(conn, {
      id,
      athleteId,
      category: data.category || 'health_screening',
      trackingCode,
      status: initialStatus,
      riskLevel: riskResult.riskLevel,
      bmi: bmiResult.bmi,
      bmiCategory: bmiResult.category,
      personal: data.personal,
      parq: data.parq,
      lifestyle: data.lifestyle,
      injuries: data.injuries,
      surgeries: data.surgeries,
      medicalConditions: data.medicalConditions,
      medications,
      signature: data.signature ?? null,
      riskResult,
      createdBy: req.coach!.sub,
    });
    await conn.commit();

    res.status(201).json({
      id,
      athleteId,
      trackingCode,
      status: initialStatus,
      riskLevel: riskResult.riskLevel,
      bmi: bmiResult.bmi,
      personal: data.personal,
      parq: data.parq,
      lifestyle: data.lifestyle,
      injuries: data.injuries,
      surgeries: data.surgeries,
      medicalConditions: data.medicalConditions,
      medications,
      signature: data.signature ?? null,
      bmiResult,
      riskResult,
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

router.patch('/:id/review', auth, async (req, res, next) => {
  try {
    const parsed = reviewHealthAssessmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'اطلاعات بررسی مربی معتبر نیست.' });
    }
    const nextStatus = parsed.data.status;
    const trainerNotes = parsed.data.trainerNotes;
    const trainerDecision = parsed.data.trainerDecision;
    const trainerName = parsed.data.trainerName || req.coach!.displayName;
    const reviewedAtIso = new Date().toISOString();

    const pool = await getPool();
    const [result] = await pool.query<{ affectedRows: number }>(
      `UPDATE assessments
       SET status = ?, trainer_name = ?, trainer_notes = ?, trainer_decision = ?,
           reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [nextStatus, trainerName, trainerNotes, trainerDecision, req.coach!.sub, req.params.id]
    );
    if (result.affectedRows !== 1) {
      return res.status(404).json({ message: 'پرونده غربالگری یافت نشد.' });
    }

    res.json({
      ok: true,
      status: nextStatus,
      review: {
        trainerName,
        trainerNotes,
        trainerDecision,
        reviewedAt: reviewedAtIso,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', auth, headCoachOnly, async (req, res, next) => {
  try {
    await (await getPool()).query('DELETE FROM assessments WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
