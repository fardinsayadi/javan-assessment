import type { MysqlPool, MysqlRow } from '../db';

export type RehabSide = 'left' | 'right' | 'bilateral';
export type RehabSeverityGrade = 'grade_1' | 'grade_2' | 'grade_3' | 'post_op';
export type RehabMechanism = 'contact' | 'non_contact' | 'overuse';
export type RehabStatus = 'active' | 'rts_cleared' | 'closed';
export type SwellingLevel = 'none' | 'mild' | 'moderate' | 'severe';

export interface RehabLogRecord {
  id: string;
  caseId: string;
  logDateJalali: string;
  painRest: number;
  painActivity: number;
  swellingLevel: SwellingLevel;
  romAffected: number | null;
  romHealthy: number | null;
  lsiPercent: number | null;
  psychReadiness: number | null;
  phaseAtLog: number;
  coachNote: string | null;
  createdAt: string;
}

export interface RehabCaseRecord {
  id: string;
  athleteName: string;
  athleteAge: number | null;
  athleteGender: 'male' | 'female' | null;
  bodyRegion: string;
  injuredStructure: string | null;
  side: RehabSide;
  severityGrade: RehabSeverityGrade;
  mechanism: RehabMechanism;
  injuryDateJalali: string;
  currentPhase: number;
  status: RehabStatus;
  redFlags: string[];
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  logsCount?: number;
  latestLog?: RehabLogRecord | null;
}

export interface RehabCaseWithLogs extends RehabCaseRecord {
  logs: RehabLogRecord[];
}

function parseRedFlags(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map(item => String(item)).filter(Boolean);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(item => String(item)).filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toIsoString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapLogRow(row: MysqlRow): RehabLogRecord {
  return {
    id: String(row.id),
    caseId: String(row.case_id),
    logDateJalali: String(row.log_date_jalali || ''),
    painRest: Number(row.pain_rest ?? 0),
    painActivity: Number(row.pain_activity ?? 0),
    swellingLevel: (row.swelling_level as SwellingLevel) || 'none',
    romAffected: toNullableNumber(row.rom_affected),
    romHealthy: toNullableNumber(row.rom_healthy),
    lsiPercent: toNullableNumber(row.lsi_percent),
    psychReadiness: toNullableNumber(row.psych_readiness),
    phaseAtLog: Number(row.phase_at_log ?? 1),
    coachNote: row.coach_note != null ? String(row.coach_note) : null,
    createdAt: toIsoString(row.created_at),
  };
}

function mapCaseRow(row: MysqlRow): RehabCaseRecord {
  return {
    id: String(row.id),
    athleteName: String(row.athlete_name || ''),
    athleteAge: toNullableNumber(row.athlete_age),
    athleteGender:
      row.athlete_gender === 'male' || row.athlete_gender === 'female' ? row.athlete_gender : null,
    bodyRegion: String(row.body_region || ''),
    injuredStructure: row.injured_structure != null ? String(row.injured_structure) : null,
    side: (row.side as RehabSide) || 'right',
    severityGrade: (row.severity_grade as RehabSeverityGrade) || 'grade_1',
    mechanism: (row.mechanism as RehabMechanism) || 'non_contact',
    injuryDateJalali: String(row.injury_date_jalali || ''),
    currentPhase: Number(row.current_phase ?? 1),
    status: (row.status as RehabStatus) || 'active',
    redFlags: parseRedFlags(row.red_flags),
    notes: row.notes != null ? String(row.notes) : null,
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}

export async function listRehabCases(pool: MysqlPool): Promise<RehabCaseRecord[]> {
  const [caseRows] = await pool.query<MysqlRow[]>(
    'SELECT * FROM rehab_cases ORDER BY updated_at DESC, created_at DESC'
  );
  if (caseRows.length === 0) return [];

  const [logRows] = await pool.query<MysqlRow[]>(
    'SELECT * FROM rehab_logs ORDER BY created_at DESC'
  );

  const logsByCase = new Map<string, RehabLogRecord[]>();
  for (const row of logRows) {
    const log = mapLogRow(row);
    const list = logsByCase.get(log.caseId) || [];
    list.push(log);
    logsByCase.set(log.caseId, list);
  }

  return caseRows.map(row => {
    const mapped = mapCaseRow(row);
    const caseLogs = logsByCase.get(mapped.id) || [];
    return {
      ...mapped,
      logsCount: caseLogs.length,
      latestLog: caseLogs[0] || null,
    };
  });
}

export async function listRehabLogsByCaseId(pool: MysqlPool, caseId: string): Promise<RehabLogRecord[]> {
  const [logRows] = await pool.query<MysqlRow[]>(
    'SELECT * FROM rehab_logs WHERE case_id = ? ORDER BY created_at DESC',
    [caseId]
  );
  return logRows.map(mapLogRow);
}

export async function getRehabCaseById(pool: MysqlPool, id: string): Promise<RehabCaseWithLogs | null> {
  const [caseRows] = await pool.query<MysqlRow[]>('SELECT * FROM rehab_cases WHERE id = ?', [id]);
  if (!caseRows[0]) return null;

  const [logRows] = await pool.query<MysqlRow[]>(
    'SELECT * FROM rehab_logs WHERE case_id = ? ORDER BY created_at DESC',
    [id]
  );

  const logs = logRows.map(mapLogRow);
  const mapped = mapCaseRow(caseRows[0]);
  return {
    ...mapped,
    logsCount: logs.length,
    latestLog: logs[0] || null,
    logs,
  };
}

export async function insertRehabCase(
  pool: MysqlPool,
  input: {
    id: string;
    athleteName: string;
    athleteAge: number | null;
    athleteGender: 'male' | 'female' | null;
    bodyRegion: string;
    injuredStructure: string | null;
    side: RehabSide;
    severityGrade: RehabSeverityGrade;
    mechanism: RehabMechanism;
    injuryDateJalali: string;
    currentPhase: number;
    status: RehabStatus;
    redFlags: string[];
    notes: string | null;
  }
): Promise<RehabCaseWithLogs> {
  await pool.query(
    `INSERT INTO rehab_cases (
      id, athlete_name, athlete_age, athlete_gender, body_region, injured_structure,
      side, severity_grade, mechanism, injury_date_jalali, current_phase, status, red_flags, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.id,
      input.athleteName,
      input.athleteAge,
      input.athleteGender,
      input.bodyRegion,
      input.injuredStructure,
      input.side,
      input.severityGrade,
      input.mechanism,
      input.injuryDateJalali,
      input.currentPhase,
      input.status,
      input.redFlags.length > 0 ? JSON.stringify(input.redFlags) : null,
      input.notes,
    ]
  );

  const created = await getRehabCaseById(pool, input.id);
  if (!created) {
    throw new Error('ثبت پرونده بازتوانی انجام نشد.');
  }
  return created;
}

export async function updateRehabCaseById(
  pool: MysqlPool,
  id: string,
  updates: Partial<{
    athleteName: string;
    athleteAge: number | null;
    athleteGender: 'male' | 'female' | null;
    bodyRegion: string;
    injuredStructure: string | null;
    side: RehabSide;
    severityGrade: RehabSeverityGrade;
    mechanism: RehabMechanism;
    injuryDateJalali: string;
    currentPhase: number;
    status: RehabStatus;
    redFlags: string[];
    notes: string | null;
  }>
): Promise<RehabCaseWithLogs | null> {
  const fields: string[] = [];
  const values: unknown[] = [];

  if (updates.athleteName !== undefined) {
    fields.push('athlete_name = ?');
    values.push(updates.athleteName);
  }
  if (updates.athleteAge !== undefined) {
    fields.push('athlete_age = ?');
    values.push(updates.athleteAge);
  }
  if (updates.athleteGender !== undefined) {
    fields.push('athlete_gender = ?');
    values.push(updates.athleteGender);
  }
  if (updates.bodyRegion !== undefined) {
    fields.push('body_region = ?');
    values.push(updates.bodyRegion);
  }
  if (updates.injuredStructure !== undefined) {
    fields.push('injured_structure = ?');
    values.push(updates.injuredStructure);
  }
  if (updates.side !== undefined) {
    fields.push('side = ?');
    values.push(updates.side);
  }
  if (updates.severityGrade !== undefined) {
    fields.push('severity_grade = ?');
    values.push(updates.severityGrade);
  }
  if (updates.mechanism !== undefined) {
    fields.push('mechanism = ?');
    values.push(updates.mechanism);
  }
  if (updates.injuryDateJalali !== undefined) {
    fields.push('injury_date_jalali = ?');
    values.push(updates.injuryDateJalali);
  }
  if (updates.currentPhase !== undefined) {
    fields.push('current_phase = ?');
    values.push(updates.currentPhase);
  }
  if (updates.status !== undefined) {
    fields.push('status = ?');
    values.push(updates.status);
  }
  if (updates.redFlags !== undefined) {
    fields.push('red_flags = ?');
    values.push(updates.redFlags.length > 0 ? JSON.stringify(updates.redFlags) : null);
  }
  if (updates.notes !== undefined) {
    fields.push('notes = ?');
    values.push(updates.notes);
  }

  if (fields.length > 0) {
    values.push(id);
    await pool.query(`UPDATE rehab_cases SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return getRehabCaseById(pool, id);
}

export async function deleteRehabCaseById(pool: MysqlPool, id: string): Promise<boolean> {
  const [result] = await pool.query<{ affectedRows?: number }>('DELETE FROM rehab_cases WHERE id = ?', [id]);
  return Boolean(result?.affectedRows && result.affectedRows > 0);
}

export async function insertRehabLog(
  pool: MysqlPool,
  input: {
    id: string;
    caseId: string;
    logDateJalali: string;
    painRest: number;
    painActivity: number;
    swellingLevel: SwellingLevel;
    romAffected: number | null;
    romHealthy: number | null;
    lsiPercent: number | null;
    psychReadiness: number | null;
    phaseAtLog: number;
    coachNote: string | null;
  }
): Promise<RehabLogRecord> {
  await pool.query(
    `INSERT INTO rehab_logs (
      id, case_id, log_date_jalali, pain_rest, pain_activity, swelling_level,
      rom_affected, rom_healthy, lsi_percent, psych_readiness, phase_at_log, coach_note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.id,
      input.caseId,
      input.logDateJalali,
      input.painRest,
      input.painActivity,
      input.swellingLevel,
      input.romAffected,
      input.romHealthy,
      input.lsiPercent,
      input.psychReadiness,
      input.phaseAtLog,
      input.coachNote,
    ]
  );

  // Sync current_phase & updated_at on parent case
  await pool.query('UPDATE rehab_cases SET current_phase = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
    input.phaseAtLog,
    input.caseId,
  ]);

  const [rows] = await pool.query<MysqlRow[]>('SELECT * FROM rehab_logs WHERE id = ?', [input.id]);
  return mapLogRow(rows[0]);
}

export async function deleteRehabLogById(pool: MysqlPool, caseId: string, logId: string): Promise<boolean> {
  const [result] = await pool.query<{ affectedRows?: number }>(
    'DELETE FROM rehab_logs WHERE id = ? AND case_id = ?',
    [logId, caseId]
  );
  return Boolean(result?.affectedRows && result.affectedRows > 0);
}
