import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getPool } from '../db';
import { auth } from '../middleware/auth';
import {
  deleteRehabCaseById,
  deleteRehabLogById,
  getRehabCaseById,
  insertRehabCase,
  insertRehabLog,
  listRehabCases,
  listRehabLogsByCaseId,
  updateRehabCaseById,
} from '../repositories/rehabRepo';

const router = Router();

const createCaseSchema = z.object({
  athleteName: z.string().trim().min(1, 'نام ورزشکار الزامی است.').max(120),
  athleteAge: z.number().int().min(5).max(100).nullable().optional(),
  athleteGender: z.enum(['male', 'female']).nullable().optional(),
  bodyRegion: z.string().trim().min(1, 'ناحیه آسیب الزامی است.').max(80),
  injuredStructure: z.string().trim().max(120).nullable().optional(),
  side: z.enum(['left', 'right', 'bilateral']).default('right'),
  severityGrade: z.enum(['grade_1', 'grade_2', 'grade_3', 'post_op']),
  mechanism: z.enum(['contact', 'non_contact', 'overuse']).default('non_contact'),
  injuryDateJalali: z.string().trim().min(1, 'تاریخ وقوع آسیب الزامی است.').max(20),
  currentPhase: z.number().int().min(1).max(4).default(1),
  status: z.enum(['active', 'rts_cleared', 'closed']).default('active'),
  redFlags: z.array(z.string().trim().min(1).max(160)).max(20).optional().default([]),
  notes: z.string().trim().max(4000).nullable().optional(),
});

const updateCaseSchema = createCaseSchema.partial();

const createLogSchema = z.object({
  logDateJalali: z.string().trim().min(1, 'تاریخ جلسه الزامی است.').max(20),
  painRest: z.number().int().min(0).max(10).default(0),
  painActivity: z.number().int().min(0).max(10).default(0),
  swellingLevel: z.enum(['none', 'mild', 'moderate', 'severe']).default('none'),
  romAffected: z.number().min(0).max(999).nullable().optional(),
  romHealthy: z.number().min(0).max(999).nullable().optional(),
  lsiPercent: z.number().min(0).max(200).nullable().optional(),
  psychReadiness: z.number().int().min(0).max(100).nullable().optional(),
  phaseAtLog: z.number().int().min(1).max(4).default(1),
  coachNote: z.string().trim().max(4000).nullable().optional(),
});

// GET /api/rehab/cases
router.get('/cases', auth, async (_req, res, next) => {
  try {
    const pool = await getPool();
    const cases = await listRehabCases(pool);
    res.json(cases);
  } catch (error) {
    next(error);
  }
});

// GET /api/rehab/cases/:id
router.get('/cases/:id', auth, async (req, res, next) => {
  try {
    const pool = await getPool();
    const rehabCase = await getRehabCaseById(pool, req.params.id);
    if (!rehabCase) {
      return res.status(404).json({ message: 'پرونده بازتوانی مورد نظر یافت نشد.' });
    }
    res.json(rehabCase);
  } catch (error) {
    next(error);
  }
});

// POST /api/rehab/cases
router.post('/cases', auth, async (req, res, next) => {
  try {
    const parsed = createCaseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'اطلاعات پرونده آسیب معتبر نیست.' });
    }
    const data = parsed.data;
    const pool = await getPool();
    const created = await insertRehabCase(pool, {
      id: randomUUID(),
      athleteName: data.athleteName,
      athleteAge: data.athleteAge ?? null,
      athleteGender: data.athleteGender ?? null,
      bodyRegion: data.bodyRegion,
      injuredStructure: data.injuredStructure || null,
      side: data.side,
      severityGrade: data.severityGrade,
      mechanism: data.mechanism,
      injuryDateJalali: data.injuryDateJalali,
      currentPhase: data.currentPhase,
      status: data.status,
      redFlags: data.redFlags,
      notes: data.notes || null,
    });
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
});

// PUT & PATCH /api/rehab/cases/:id
const handleUpdateCase = async (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
  try {
    const parsed = updateCaseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'مقادیر ویرایش پرونده معتبر نیست.' });
    }
    const pool = await getPool();
    const updated = await updateRehabCaseById(pool, req.params.id, parsed.data);
    if (!updated) {
      return res.status(404).json({ message: 'پرونده بازتوانی مورد نظر یافت نشد.' });
    }
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

router.put('/cases/:id', auth, handleUpdateCase);
router.patch('/cases/:id', auth, handleUpdateCase);

// GET /api/rehab/cases/:id/logs
router.get('/cases/:id/logs', auth, async (req, res, next) => {
  try {
    const pool = await getPool();
    const existing = await getRehabCaseById(pool, req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'پرونده بازتوانی مورد نظر یافت نشد.' });
    }
    const logs = await listRehabLogsByCaseId(pool, req.params.id);
    res.json(logs);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/rehab/cases/:id
router.delete('/cases/:id', auth, async (req, res, next) => {
  try {
    const pool = await getPool();
    const deleted = await deleteRehabCaseById(pool, req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'پرونده بازتوانی مورد نظر یافت نشد.' });
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// POST /api/rehab/cases/:id/logs
router.post('/cases/:id/logs', auth, async (req, res, next) => {
  try {
    const parsed = createLogSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'اطلاعات جلسه پایش معتبر نیست.' });
    }
    const pool = await getPool();
    const existing = await getRehabCaseById(pool, req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'پرونده بازتوانی مورد نظر یافت نشد.' });
    }

    const d = parsed.data;
    const log = await insertRehabLog(pool, {
      id: randomUUID(),
      caseId: req.params.id,
      logDateJalali: d.logDateJalali,
      painRest: d.painRest,
      painActivity: d.painActivity,
      swellingLevel: d.swellingLevel,
      romAffected: d.romAffected ?? null,
      romHealthy: d.romHealthy ?? null,
      lsiPercent: d.lsiPercent ?? null,
      psychReadiness: d.psychReadiness ?? null,
      phaseAtLog: d.phaseAtLog,
      coachNote: d.coachNote || null,
    });
    res.status(201).json(log);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/rehab/cases/:caseId/logs/:logId
router.delete('/cases/:caseId/logs/:logId', auth, async (req, res, next) => {
  try {
    const pool = await getPool();
    const deleted = await deleteRehabLogById(pool, req.params.caseId, req.params.logId);
    if (!deleted) {
      return res.status(404).json({ message: 'گزارش جلسه مورد نظر یافت نشد.' });
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
