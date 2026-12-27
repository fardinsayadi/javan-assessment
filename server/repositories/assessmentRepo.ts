import { MysqlConnection, MysqlPool, MysqlRow } from '../db';

type Queryable = MysqlPool | MysqlConnection;

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function toOptNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function toStrArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(x => String(x || '').trim()).filter(Boolean);
}

export interface NormalizedAssessmentInput {
  id: string;
  athleteId: string | null;
  category: string;
  trackingCode: string | null;
  status: 'PENDING' | 'APPROVED' | 'REFERRAL_NEEDED' | 'CONDITIONAL';
  riskLevel: 'GREEN' | 'YELLOW' | 'RED';
  bmi: number | null;
  bmiCategory: string | null;
  personal: Record<string, unknown>;
  parq: Record<string, unknown>;
  lifestyle: Record<string, unknown>;
  injuries: Record<string, unknown>;
  surgeries: Record<string, unknown>;
  medicalConditions: Record<string, unknown>;
  medications: Array<{ name: string; dosage: string; reason: string }>;
  signature: string | null;
  riskResult?: {
    riskTitle?: string;
    recommendation?: string;
    positiveParqCount?: number;
    flags?: Array<{ source: string; level: string; message: string }>;
    warnings?: Array<{ source: string; level: string; message: string }>;
  };
  review?: {
    trainerName?: string;
    trainerNotes?: string;
    trainerDecision?: string;
    reviewedAt?: string;
  } | null;
  createdBy: string | null;
  reviewedBy?: string | null;
}

export async function insertAssessmentNormalized(conn: Queryable, input: NormalizedAssessmentInput): Promise<void> {
  const p = asObj(input.personal);
  const life = asObj(input.lifestyle);
  const inj = asObj(input.injuries);
  const surg = asObj(input.surgeries);
  const medCond = asObj(input.medicalConditions);
  const risk = input.riskResult || {};
  const rev = input.review || null;

  await conn.query(
    `INSERT INTO assessments (
      id, athlete_id, category, tracking_code, status, risk_level, bmi, bmi_category,
      full_name, gender, phone, birth_date, age, height_cm, weight_kg,
      doctor_name, doctor_phone, physiotherapist_name,
      occupation, special_shoes, prolonged_sitting, repetitive_movement, repetitive_movement_desc, stress_level, recreation,
      injury_type, injury_occurrence_time, injury_has_symptoms,
      had_surgery, surgery_type, surgery_date,
      risk_title, risk_recommendation, positive_parq_count,
      signature, trainer_name, trainer_notes, trainer_decision,
      created_by, reviewed_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      athlete_id = VALUES(athlete_id),
      category = VALUES(category),
      status = VALUES(status),
      risk_level = VALUES(risk_level),
      bmi = VALUES(bmi),
      bmi_category = VALUES(bmi_category),
      full_name = VALUES(full_name),
      gender = VALUES(gender),
      phone = VALUES(phone),
      birth_date = VALUES(birth_date),
      age = VALUES(age),
      height_cm = VALUES(height_cm),
      weight_kg = VALUES(weight_kg),
      doctor_name = VALUES(doctor_name),
      doctor_phone = VALUES(doctor_phone),
      physiotherapist_name = VALUES(physiotherapist_name),
      occupation = VALUES(occupation),
      special_shoes = VALUES(special_shoes),
      prolonged_sitting = VALUES(prolonged_sitting),
      repetitive_movement = VALUES(repetitive_movement),
      repetitive_movement_desc = VALUES(repetitive_movement_desc),
      stress_level = VALUES(stress_level),
      recreation = VALUES(recreation),
      injury_type = VALUES(injury_type),
      injury_occurrence_time = VALUES(injury_occurrence_time),
      injury_has_symptoms = VALUES(injury_has_symptoms),
      had_surgery = VALUES(had_surgery),
      surgery_type = VALUES(surgery_type),
      surgery_date = VALUES(surgery_date),
      risk_title = VALUES(risk_title),
      risk_recommendation = VALUES(risk_recommendation),
      positive_parq_count = VALUES(positive_parq_count),
      signature = VALUES(signature),
      trainer_name = VALUES(trainer_name),
      trainer_notes = VALUES(trainer_notes),
      trainer_decision = VALUES(trainer_decision),
      reviewed_by = VALUES(reviewed_by)`,
    [
      input.id,
      input.athleteId,
      input.category || 'health_screening',
      input.trackingCode,
      input.status,
      input.riskLevel,
      input.bmi,
      input.bmiCategory,
      String(p.fullName || ''),
      String(p.gender || ''),
      String(p.phone || ''),
      String(p.birthDate || ''),
      toOptNum(p.age),
      toOptNum(p.height),
      toOptNum(p.weight),
      String(p.doctorName || ''),
      String(p.doctorPhone || ''),
      String(p.physiotherapistName || ''),
      String(life.occupation || ''),
      String(life.specialShoes || ''),
      Boolean(life.prolongedSitting),
      Boolean(life.repetitiveMovement),
      life.repetitiveMovementDesc ? String(life.repetitiveMovementDesc) : null,
      toOptNum(life.stressLevel) !== null ? Math.round(Number(life.stressLevel)) : null,
      String(life.recreation || ''),
      String(inj.injuryType || ''),
      String(inj.occurrenceTime || ''),
      Boolean(inj.hasSymptoms),
      Boolean(surg.hadSurgery),
      String(surg.surgeryType || ''),
      String(surg.surgeryDate || ''),
      String(risk.riskTitle || ''),
      risk.recommendation ? String(risk.recommendation) : null,
      Math.round(Number(risk.positiveParqCount || 0)),
      input.signature,
      rev?.trainerName ?? null,
      rev?.trainerNotes ?? null,
      rev?.trainerDecision ?? null,
      input.createdBy,
      input.reviewedBy ?? null,
    ]
  );

  // Replace child tables cleanly
  await conn.query('DELETE FROM assessment_parq_answers WHERE assessment_id = ?', [input.id]);
  for (const [qKey, qVal] of Object.entries(asObj(input.parq))) {
    if (qVal === undefined || qVal === null) continue;
    const isBool = typeof qVal === 'boolean';
    await conn.query(
      `INSERT INTO assessment_parq_answers (assessment_id, question_key, answer_bool, answer_text)
       VALUES (?, ?, ?, ?)`,
      [input.id, qKey.slice(0, 100), isBool ? qVal : null, isBool ? null : String(qVal)]
    );
  }

  await conn.query('DELETE FROM assessment_medications WHERE assessment_id = ?', [input.id]);
  for (const med of input.medications || []) {
    if (!med?.name) continue;
    await conn.query(
      'INSERT INTO assessment_medications (assessment_id, name, dosage, reason) VALUES (?, ?, ?, ?)',
      [input.id, String(med.name).slice(0, 200), String(med.dosage || '').slice(0, 120), String(med.reason || '').slice(0, 255)]
    );
  }

  await conn.query('DELETE FROM assessment_list_items WHERE assessment_id = ?', [input.id]);
  const listEntries: Array<['hobby' | 'affected_area' | 'chronic_condition', string[]]> = [
    ['hobby', toStrArray(life.hobbies)],
    ['affected_area', toStrArray(inj.affectedAreas)],
    ['chronic_condition', toStrArray(medCond.chronicConditions)],
  ];
  for (const [listType, values] of listEntries) {
    for (const val of values) {
      await conn.query(
        'INSERT INTO assessment_list_items (assessment_id, list_type, item_value) VALUES (?, ?, ?)',
        [input.id, listType, val.slice(0, 255)]
      );
    }
  }

  await conn.query('DELETE FROM assessment_risk_flags WHERE assessment_id = ?', [input.id]);
  const flagGroups: Array<['flag' | 'warning', Array<{ source: string; level: string; message: string }>]> = [
    ['flag', Array.isArray(risk.flags) ? risk.flags : []],
    ['warning', Array.isArray(risk.warnings) ? risk.warnings : []],
  ];
  for (const [kind, list] of flagGroups) {
    for (const item of list) {
      const level = ['HIGH', 'MODERATE', 'LOW'].includes(item.level) ? item.level : 'LOW';
      await conn.query(
        'INSERT INTO assessment_risk_flags (assessment_id, flag_kind, source, level, message) VALUES (?, ?, ?, ?, ?)',
        [input.id, kind, String(item.source || '').slice(0, 120), level, String(item.message || '')]
      );
    }
  }
}

export async function hydrateAssessments(pool: MysqlPool, rows: MysqlRow[]): Promise<Record<string, unknown>[]> {
  if (rows.length === 0) return [];
  const ids = rows.map(r => String(r.id));
  const placeholders = ids.map(() => '?').join(',');

  const [parqRows] = await pool.query<MysqlRow[]>(
    `SELECT assessment_id, question_key, answer_bool, answer_text FROM assessment_parq_answers WHERE assessment_id IN (${placeholders})`,
    ids
  );
  const [medRows] = await pool.query<MysqlRow[]>(
    `SELECT assessment_id, name, dosage, reason FROM assessment_medications WHERE assessment_id IN (${placeholders}) ORDER BY id ASC`,
    ids
  );
  const [listRows] = await pool.query<MysqlRow[]>(
    `SELECT assessment_id, list_type, item_value FROM assessment_list_items WHERE assessment_id IN (${placeholders}) ORDER BY id ASC`,
    ids
  );
  const [flagRows] = await pool.query<MysqlRow[]>(
    `SELECT assessment_id, flag_kind, source, level, message FROM assessment_risk_flags WHERE assessment_id IN (${placeholders}) ORDER BY id ASC`,
    ids
  );

  const parqMap = new Map<string, Record<string, boolean | string>>();
  for (const r of parqRows) {
    const aid = String(r.assessment_id);
    const map = parqMap.get(aid) || {};
    map[String(r.question_key)] =
      r.answer_bool !== null && r.answer_bool !== undefined ? Boolean(r.answer_bool) : String(r.answer_text || '');
    parqMap.set(aid, map);
  }

  const medMap = new Map<string, Array<{ name: string; dosage: string; reason: string }>>();
  for (const r of medRows) {
    const aid = String(r.assessment_id);
    const list = medMap.get(aid) || [];
    list.push({ name: String(r.name || ''), dosage: String(r.dosage || ''), reason: String(r.reason || '') });
    medMap.set(aid, list);
  }

  const hobbyMap = new Map<string, string[]>();
  const areaMap = new Map<string, string[]>();
  const chronicMap = new Map<string, string[]>();
  for (const r of listRows) {
    const aid = String(r.assessment_id);
    const val = String(r.item_value || '');
    const target =
      r.list_type === 'hobby' ? hobbyMap : r.list_type === 'affected_area' ? areaMap : chronicMap;
    const list = target.get(aid) || [];
    list.push(val);
    target.set(aid, list);
  }

  const flagsMap = new Map<string, Array<{ source: string; level: string; message: string }>>();
  const warningsMap = new Map<string, Array<{ source: string; level: string; message: string }>>();
  for (const r of flagRows) {
    const aid = String(r.assessment_id);
    const target = r.flag_kind === 'flag' ? flagsMap : warningsMap;
    const list = target.get(aid) || [];
    list.push({ source: String(r.source || ''), level: String(r.level || 'LOW'), message: String(r.message || '') });
    target.set(aid, list);
  }

  return rows.map(row => {
    const aid = String(row.id);
    const bmiVal = row.bmi !== null && row.bmi !== undefined ? Number(row.bmi) : null;
    const out: Record<string, unknown> = {
      id: aid,
      athleteId: row.athlete_id ? String(row.athlete_id) : null,
      trackingCode: row.tracking_code ? String(row.tracking_code) : null,
      status: String(row.status),
      riskLevel: String(row.risk_level),
      bmi: bmiVal,
      createdBy: row.created_by ? String(row.created_by) : null,
      reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
      reviewedAt: row.reviewed_at ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      personal: {
        fullName: String(row.full_name || ''),
        gender: String(row.gender || ''),
        phone: String(row.phone || ''),
        birthDate: String(row.birth_date || ''),
        age: row.age !== null && row.age !== undefined ? Number(row.age) : 0,
        height: row.height_cm !== null && row.height_cm !== undefined ? Number(row.height_cm) : 0,
        weight: row.weight_kg !== null && row.weight_kg !== undefined ? Number(row.weight_kg) : 0,
        doctorName: String(row.doctor_name || ''),
        doctorPhone: String(row.doctor_phone || ''),
        physiotherapistName: String(row.physiotherapist_name || ''),
      },
      parq: parqMap.get(aid) || {},
      lifestyle: {
        occupation: String(row.occupation || ''),
        specialShoes: String(row.special_shoes || ''),
        prolongedSitting: Boolean(row.prolonged_sitting),
        repetitiveMovement: Boolean(row.repetitive_movement),
        repetitiveMovementDesc: String(row.repetitive_movement_desc || ''),
        stressLevel: row.stress_level !== null && row.stress_level !== undefined ? Number(row.stress_level) : 0,
        recreation: String(row.recreation || ''),
        hobbies: hobbyMap.get(aid) || [],
      },
      injuries: {
        affectedAreas: areaMap.get(aid) || [],
        injuryType: String(row.injury_type || ''),
        occurrenceTime: String(row.injury_occurrence_time || ''),
        hasSymptoms: Boolean(row.injury_has_symptoms),
      },
      surgeries: {
        hadSurgery: Boolean(row.had_surgery),
        surgeryType: String(row.surgery_type || ''),
        surgeryDate: String(row.surgery_date || ''),
      },
      medicalConditions: {
        chronicConditions: chronicMap.get(aid) || [],
      },
      medications: medMap.get(aid) || [],
      signature: row.signature !== null && row.signature !== undefined ? String(row.signature) : null,
      bmiResult: {
        bmi: bmiVal,
        category: String(row.bmi_category || ''),
      },
      riskResult: {
        riskLevel: String(row.risk_level),
        riskTitle: String(row.risk_title || ''),
        recommendation: String(row.risk_recommendation || ''),
        positiveParqCount: Number(row.positive_parq_count || 0),
        flags: flagsMap.get(aid) || [],
        warnings: warningsMap.get(aid) || [],
      },
    };

    if (row.trainer_name || row.trainer_notes || row.trainer_decision || row.reviewed_at) {
      out.review = {
        trainerName: String(row.trainer_name || ''),
        trainerNotes: String(row.trainer_notes || ''),
        trainerDecision: String(row.trainer_decision || ''),
        reviewedAt: row.reviewed_at ? new Date(String(row.reviewed_at)).toISOString() : '',
      };
    }

    return out;
  });
}
