import { MysqlConnection, MysqlPool, MysqlRow } from '../db';

type Queryable = MysqlPool | MysqlConnection;

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function toOptNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function toOptBool(v: unknown): boolean | null {
  if (v === null || v === undefined) return null;
  return Boolean(v);
}

function toOptStr(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  return String(v);
}

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function hasAnyDefined(obj: Record<string, unknown> | null): boolean {
  if (!obj) return false;
  return Object.values(obj).some(v => v !== undefined && v !== null && v !== '');
}

function mapFmsRow(row: MysqlRow | undefined): Record<string, unknown> | undefined {
  if (!row) return undefined;
  const out: Record<string, unknown> = {};
  if (row.deep_squat !== null && row.deep_squat !== undefined) out.deepSquat = Number(row.deep_squat);
  if (row.hurdle_step_right !== null && row.hurdle_step_right !== undefined) out.hurdleStepRight = Number(row.hurdle_step_right);
  if (row.hurdle_step_left !== null && row.hurdle_step_left !== undefined) out.hurdleStepLeft = Number(row.hurdle_step_left);
  if (row.inline_lunge_right !== null && row.inline_lunge_right !== undefined) out.inlineLungeRight = Number(row.inline_lunge_right);
  if (row.inline_lunge_left !== null && row.inline_lunge_left !== undefined) out.inlineLungeLeft = Number(row.inline_lunge_left);
  if (row.shoulder_mobility_right !== null && row.shoulder_mobility_right !== undefined) out.shoulderMobilityRight = Number(row.shoulder_mobility_right);
  if (row.shoulder_mobility_left !== null && row.shoulder_mobility_left !== undefined) out.shoulderMobilityLeft = Number(row.shoulder_mobility_left);
  if (row.active_slr_right !== null && row.active_slr_right !== undefined) out.activeStraightLegRaiseRight = Number(row.active_slr_right);
  if (row.active_slr_left !== null && row.active_slr_left !== undefined) out.activeStraightLegRaiseLeft = Number(row.active_slr_left);
  if (row.trunk_stability_push_up !== null && row.trunk_stability_push_up !== undefined) out.trunkStabilityPushUp = Number(row.trunk_stability_push_up);
  if (row.rotary_stability_right !== null && row.rotary_stability_right !== undefined) out.rotaryStabilityRight = Number(row.rotary_stability_right);
  if (row.rotary_stability_left !== null && row.rotary_stability_left !== undefined) out.rotaryStabilityLeft = Number(row.rotary_stability_left);
  if (row.shoulder_clearing_right_pain !== null && row.shoulder_clearing_right_pain !== undefined) out.shoulderClearingRightPain = Boolean(row.shoulder_clearing_right_pain);
  if (row.shoulder_clearing_left_pain !== null && row.shoulder_clearing_left_pain !== undefined) out.shoulderClearingLeftPain = Boolean(row.shoulder_clearing_left_pain);
  if (row.extension_clearing_pain !== null && row.extension_clearing_pain !== undefined) out.extensionClearingPain = Boolean(row.extension_clearing_pain);
  if (row.flexion_clearing_pain !== null && row.flexion_clearing_pain !== undefined) out.flexionClearingPain = Boolean(row.flexion_clearing_pain);
  if (row.notes !== null && row.notes !== undefined) out.notes = String(row.notes);
  return Object.keys(out).length > 0 ? out : undefined;
}

function mapImuRow(row: MysqlRow | undefined): Record<string, unknown> | undefined {
  if (!row) return undefined;
  const out: Record<string, unknown> = {};
  if (row.jump_height_cm !== null && row.jump_height_cm !== undefined) out.jumpHeightCm = Number(row.jump_height_cm);
  if (row.gct_ms !== null && row.gct_ms !== undefined) out.gctMs = Number(row.gct_ms);
  if (row.rsi !== null && row.rsi !== undefined) out.rsi = Number(row.rsi);
  if (row.gait_symmetry_left !== null && row.gait_symmetry_left !== undefined) out.gaitSymmetryLeft = Number(row.gait_symmetry_left);
  if (row.peak_velocity_ms !== null && row.peak_velocity_ms !== undefined) out.peakVelocityMs = Number(row.peak_velocity_ms);
  if (row.notes !== null && row.notes !== undefined) out.notes = String(row.notes);
  return Object.keys(out).length > 0 ? out : undefined;
}

function mapRecoveryRow(row: MysqlRow | undefined): Record<string, unknown> | undefined {
  if (!row) return undefined;
  const out: Record<string, unknown> = {};
  if (row.hrv_ms !== null && row.hrv_ms !== undefined) out.hrvMs = Number(row.hrv_ms);
  if (row.hrv_baseline_ms !== null && row.hrv_baseline_ms !== undefined) out.hrvBaselineMs = Number(row.hrv_baseline_ms);
  if (row.resting_heart_rate !== null && row.resting_heart_rate !== undefined) out.restingHeartRate = Number(row.resting_heart_rate);
  if (row.sleep_score !== null && row.sleep_score !== undefined) out.sleepScore = Number(row.sleep_score);
  if (row.fatigue_index !== null && row.fatigue_index !== undefined) out.fatigueIndex = Number(row.fatigue_index);
  if (row.acwr !== null && row.acwr !== undefined) out.acwr = Number(row.acwr);
  if (row.rehab_stage !== null && row.rehab_stage !== undefined) out.rehabStage = String(row.rehab_stage);
  if (row.clearance_pct !== null && row.clearance_pct !== undefined) out.clearancePct = Number(row.clearance_pct);
  return Object.keys(out).length > 0 ? out : undefined;
}

function mapIgnoredFlags(row: MysqlRow): Record<string, boolean> | undefined {
  const out: Record<string, boolean> = {};
  if (row.ignore_body_composition) out.bodyComposition = true;
  if (row.ignore_push_ups) out.pushUps = true;
  if (row.ignore_curls_up) out.curlsUp = true;
  if (row.ignore_strength) out.strength = true;
  if (row.ignore_cindy) out.cindy = true;
  if (row.ignore_y_balance) out.yBalance = true;
  if (row.ignore_imu) out.imu = true;
  return Object.keys(out).length > 0 ? out : undefined;
}

function mapPostureRow(row: MysqlRow | undefined): Record<string, unknown> | undefined {
  if (!row || !row.data) return undefined;
  const raw = row.data;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return asObj(parsed) || undefined;
    } catch {
      return undefined;
    }
  }
  return asObj(raw) || undefined;
}

async function upsertPostureTable(
  conn: Queryable,
  athleteId: string,
  postureRaw: unknown
): Promise<void> {
  const posture = asObj(postureRaw);
  if (!hasAnyDefined(posture)) {
    await conn.query('DELETE FROM athlete_posture WHERE athlete_id = ?', [athleteId]);
    return;
  }
  await conn.query(
    `INSERT INTO athlete_posture (athlete_id, data)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = CURRENT_TIMESTAMP`,
    [athleteId, JSON.stringify(posture)]
  );
}

async function upsertFmsTable(
  conn: Queryable,
  table: 'athlete_fms' | 'athlete_history_fms',
  fkCol: 'athlete_id' | 'history_id',
  fkId: string,
  fmsRaw: unknown
): Promise<void> {
  const fms = asObj(fmsRaw);
  if (!hasAnyDefined(fms)) {
    await conn.query(`DELETE FROM ${table} WHERE ${fkCol} = ?`, [fkId]);
    return;
  }
  await conn.query(
    `INSERT INTO ${table} (
      ${fkCol}, deep_squat, hurdle_step_right, hurdle_step_left, inline_lunge_right, inline_lunge_left,
      shoulder_mobility_right, shoulder_mobility_left, active_slr_right, active_slr_left,
      trunk_stability_push_up, rotary_stability_right, rotary_stability_left,
      shoulder_clearing_right_pain, shoulder_clearing_left_pain, extension_clearing_pain, flexion_clearing_pain, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      deep_squat = VALUES(deep_squat),
      hurdle_step_right = VALUES(hurdle_step_right),
      hurdle_step_left = VALUES(hurdle_step_left),
      inline_lunge_right = VALUES(inline_lunge_right),
      inline_lunge_left = VALUES(inline_lunge_left),
      shoulder_mobility_right = VALUES(shoulder_mobility_right),
      shoulder_mobility_left = VALUES(shoulder_mobility_left),
      active_slr_right = VALUES(active_slr_right),
      active_slr_left = VALUES(active_slr_left),
      trunk_stability_push_up = VALUES(trunk_stability_push_up),
      rotary_stability_right = VALUES(rotary_stability_right),
      rotary_stability_left = VALUES(rotary_stability_left),
      shoulder_clearing_right_pain = VALUES(shoulder_clearing_right_pain),
      shoulder_clearing_left_pain = VALUES(shoulder_clearing_left_pain),
      extension_clearing_pain = VALUES(extension_clearing_pain),
      flexion_clearing_pain = VALUES(flexion_clearing_pain),
      notes = VALUES(notes)`,
    [
      fkId,
      toOptNum(fms!.deepSquat),
      toOptNum(fms!.hurdleStepRight),
      toOptNum(fms!.hurdleStepLeft),
      toOptNum(fms!.inlineLungeRight),
      toOptNum(fms!.inlineLungeLeft),
      toOptNum(fms!.shoulderMobilityRight),
      toOptNum(fms!.shoulderMobilityLeft),
      toOptNum(fms!.activeStraightLegRaiseRight),
      toOptNum(fms!.activeStraightLegRaiseLeft),
      toOptNum(fms!.trunkStabilityPushUp),
      toOptNum(fms!.rotaryStabilityRight),
      toOptNum(fms!.rotaryStabilityLeft),
      toOptBool(fms!.shoulderClearingRightPain),
      toOptBool(fms!.shoulderClearingLeftPain),
      toOptBool(fms!.extensionClearingPain),
      toOptBool(fms!.flexionClearingPain),
      toOptStr(fms!.notes),
    ]
  );
}

async function upsertImuTable(
  conn: Queryable,
  table: 'athlete_imu' | 'athlete_history_imu',
  fkCol: 'athlete_id' | 'history_id',
  fkId: string,
  imuRaw: unknown
): Promise<void> {
  const imu = asObj(imuRaw);
  if (!hasAnyDefined(imu)) {
    await conn.query(`DELETE FROM ${table} WHERE ${fkCol} = ?`, [fkId]);
    return;
  }
  await conn.query(
    `INSERT INTO ${table} (
      ${fkCol}, jump_height_cm, gct_ms, rsi, gait_symmetry_left, peak_velocity_ms, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      jump_height_cm = VALUES(jump_height_cm),
      gct_ms = VALUES(gct_ms),
      rsi = VALUES(rsi),
      gait_symmetry_left = VALUES(gait_symmetry_left),
      peak_velocity_ms = VALUES(peak_velocity_ms),
      notes = VALUES(notes)`,
    [
      fkId,
      toOptNum(imu!.jumpHeightCm),
      toOptNum(imu!.gctMs),
      toOptNum(imu!.rsi),
      toOptNum(imu!.gaitSymmetryLeft),
      toOptNum(imu!.peakVelocityMs),
      toOptStr(imu!.notes),
    ]
  );
}

async function upsertRecoveryTable(
  conn: Queryable,
  table: 'athlete_recovery' | 'athlete_history_recovery',
  fkCol: 'athlete_id' | 'history_id',
  fkId: string,
  recRaw: unknown
): Promise<void> {
  const rec = asObj(recRaw);
  if (!hasAnyDefined(rec)) {
    await conn.query(`DELETE FROM ${table} WHERE ${fkCol} = ?`, [fkId]);
    return;
  }
  await conn.query(
    `INSERT INTO ${table} (
      ${fkCol}, hrv_ms, hrv_baseline_ms, resting_heart_rate, sleep_score, fatigue_index, acwr, rehab_stage, clearance_pct
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      hrv_ms = VALUES(hrv_ms),
      hrv_baseline_ms = VALUES(hrv_baseline_ms),
      resting_heart_rate = VALUES(resting_heart_rate),
      sleep_score = VALUES(sleep_score),
      fatigue_index = VALUES(fatigue_index),
      acwr = VALUES(acwr),
      rehab_stage = VALUES(rehab_stage),
      clearance_pct = VALUES(clearance_pct)`,
    [
      fkId,
      toOptNum(rec!.hrvMs),
      toOptNum(rec!.hrvBaselineMs),
      toOptNum(rec!.restingHeartRate),
      toOptNum(rec!.sleepScore),
      toOptNum(rec!.fatigueIndex),
      toOptNum(rec!.acwr),
      toOptStr(rec!.rehabStage),
      toOptNum(rec!.clearancePct),
    ]
  );
}

export async function upsertAthlete(
  conn: Queryable,
  athlete: Record<string, unknown>,
  createdBy: string | null
): Promise<void> {
  const id = String(athlete.id || '');
  const ignored = asObj(athlete.ignoredTests) || {};

  await conn.query(
    `INSERT INTO athletes (
      id, name, age, gender, assessment_date, sport_role, profile_image, notes,
      height_cm, weight_kg, waist_cm, hip_cm,
      push_ups, curls_up, plank_seconds, three_rm_weight, three_rm_reps, three_rm_exercise,
      cindy_rounds, cindy_extra_reps, ymca_recovery_hr,
      limb_length_right_cm, limb_length_left_cm,
      anterior_right_cm, anterior_left_cm,
      posteromedial_right_cm, posteromedial_left_cm,
      posterolateral_right_cm, posterolateral_left_cm,
      ignore_body_composition, ignore_push_ups, ignore_curls_up, ignore_strength,
      ignore_cindy, ignore_y_balance, ignore_imu,
      created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      name = VALUES(name),
      age = VALUES(age),
      gender = VALUES(gender),
      assessment_date = VALUES(assessment_date),
      sport_role = VALUES(sport_role),
      profile_image = VALUES(profile_image),
      notes = VALUES(notes),
      height_cm = VALUES(height_cm),
      weight_kg = VALUES(weight_kg),
      waist_cm = VALUES(waist_cm),
      hip_cm = VALUES(hip_cm),
      push_ups = VALUES(push_ups),
      curls_up = VALUES(curls_up),
      plank_seconds = VALUES(plank_seconds),
      three_rm_weight = VALUES(three_rm_weight),
      three_rm_reps = VALUES(three_rm_reps),
      three_rm_exercise = VALUES(three_rm_exercise),
      cindy_rounds = VALUES(cindy_rounds),
      cindy_extra_reps = VALUES(cindy_extra_reps),
      ymca_recovery_hr = VALUES(ymca_recovery_hr),
      limb_length_right_cm = VALUES(limb_length_right_cm),
      limb_length_left_cm = VALUES(limb_length_left_cm),
      anterior_right_cm = VALUES(anterior_right_cm),
      anterior_left_cm = VALUES(anterior_left_cm),
      posteromedial_right_cm = VALUES(posteromedial_right_cm),
      posteromedial_left_cm = VALUES(posteromedial_left_cm),
      posterolateral_right_cm = VALUES(posterolateral_right_cm),
      posterolateral_left_cm = VALUES(posterolateral_left_cm),
      ignore_body_composition = VALUES(ignore_body_composition),
      ignore_push_ups = VALUES(ignore_push_ups),
      ignore_curls_up = VALUES(ignore_curls_up),
      ignore_strength = VALUES(ignore_strength),
      ignore_cindy = VALUES(ignore_cindy),
      ignore_y_balance = VALUES(ignore_y_balance),
      ignore_imu = VALUES(ignore_imu),
      updated_at = CURRENT_TIMESTAMP`,
    [
      id,
      String(athlete.name || ''),
      toNum(athlete.age, 0),
      athlete.gender === 'female' ? 'female' : 'male',
      String(athlete.date || ''),
      toOptStr(athlete.sportRole),
      toOptStr(athlete.profileImage),
      toOptStr(athlete.notes),
      toNum(athlete.height, 0),
      toNum(athlete.weight, 0),
      toNum(athlete.waist, 0),
      toNum(athlete.hip, 0),
      Math.round(toNum(athlete.pushUps, 0)),
      Math.round(toNum(athlete.curlsUp, 0)),
      toOptNum(athlete.plankSeconds) !== null ? Math.round(toNum(athlete.plankSeconds, 0)) : null,
      toNum(athlete.threeRmWeight, 0),
      Math.max(1, Math.min(30, Math.round(toNum(athlete.threeRmReps, 3) || 3))),
      String(athlete.threeRmExercise || ''),
      toOptNum(athlete.cindyRounds) !== null ? Math.round(toNum(athlete.cindyRounds, 0)) : null,
      toOptNum(athlete.cindyExtraReps) !== null ? Math.round(toNum(athlete.cindyExtraReps, 0)) : null,
      toOptNum(athlete.ymcaRecoveryHeartRate) !== null ? Math.round(toNum(athlete.ymcaRecoveryHeartRate, 0)) : null,
      toNum(athlete.limbLengthRight, 0),
      toNum(athlete.limbLengthLeft, 0),
      toNum(athlete.anteriorRight, 0),
      toNum(athlete.anteriorLeft, 0),
      toNum(athlete.posteromedialRight, 0),
      toNum(athlete.posteromedialLeft, 0),
      toNum(athlete.posterolateralRight, 0),
      toNum(athlete.posterolateralLeft, 0),
      Boolean(ignored.bodyComposition),
      Boolean(ignored.pushUps),
      Boolean(ignored.curlsUp),
      Boolean(ignored.strength),
      Boolean(ignored.cindy),
      Boolean(ignored.yBalance),
      Boolean(ignored.imu),
      createdBy,
    ]
  );

  await upsertFmsTable(conn, 'athlete_fms', 'athlete_id', id, athlete.fms);
  await upsertPostureTable(conn, id, athlete.posture);
  await upsertImuTable(conn, 'athlete_imu', 'athlete_id', id, athlete.imu);
  await upsertRecoveryTable(conn, 'athlete_recovery', 'athlete_id', id, athlete.recovery);

  await conn.query('DELETE FROM athlete_history WHERE athlete_id = ?', [id]);
  const historyList = Array.isArray(athlete.history) ? athlete.history : [];
  for (let idx = 0; idx < historyList.length; idx++) {
    const rec = asObj(historyList[idx]);
    if (!rec) continue;
    const rawHistId = String(rec.id || `${id}-hist-${idx + 1}`).slice(0, 120);
    const histIgnored = asObj(rec.ignoredTests) || {};
    await conn.query(
      `INSERT INTO athlete_history (
        id, athlete_id, session_order, session_title, assessment_date,
        height_cm, weight_kg, waist_cm, hip_cm,
        push_ups, curls_up, plank_seconds, three_rm_weight, three_rm_reps, three_rm_exercise,
        cindy_rounds, cindy_extra_reps, ymca_recovery_hr,
        limb_length_right_cm, limb_length_left_cm,
        anterior_right_cm, anterior_left_cm,
        posteromedial_right_cm, posteromedial_left_cm,
        posterolateral_right_cm, posterolateral_left_cm,
        ignore_body_composition, ignore_push_ups, ignore_curls_up, ignore_strength,
        ignore_cindy, ignore_y_balance, ignore_imu, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        athlete_id = VALUES(athlete_id),
        session_order = VALUES(session_order),
        session_title = VALUES(session_title),
        assessment_date = VALUES(assessment_date),
        height_cm = VALUES(height_cm),
        weight_kg = VALUES(weight_kg),
        waist_cm = VALUES(waist_cm),
        hip_cm = VALUES(hip_cm),
        push_ups = VALUES(push_ups),
        curls_up = VALUES(curls_up),
        plank_seconds = VALUES(plank_seconds),
        three_rm_weight = VALUES(three_rm_weight),
        three_rm_reps = VALUES(three_rm_reps),
        three_rm_exercise = VALUES(three_rm_exercise),
        cindy_rounds = VALUES(cindy_rounds),
        cindy_extra_reps = VALUES(cindy_extra_reps),
        ymca_recovery_hr = VALUES(ymca_recovery_hr),
        limb_length_right_cm = VALUES(limb_length_right_cm),
        limb_length_left_cm = VALUES(limb_length_left_cm),
        anterior_right_cm = VALUES(anterior_right_cm),
        anterior_left_cm = VALUES(anterior_left_cm),
        posteromedial_right_cm = VALUES(posteromedial_right_cm),
        posteromedial_left_cm = VALUES(posteromedial_left_cm),
        posterolateral_right_cm = VALUES(posterolateral_right_cm),
        posterolateral_left_cm = VALUES(posterolateral_left_cm),
        ignore_body_composition = VALUES(ignore_body_composition),
        ignore_push_ups = VALUES(ignore_push_ups),
        ignore_curls_up = VALUES(ignore_curls_up),
        ignore_strength = VALUES(ignore_strength),
        ignore_cindy = VALUES(ignore_cindy),
        ignore_y_balance = VALUES(ignore_y_balance),
        ignore_imu = VALUES(ignore_imu),
        notes = VALUES(notes)`,
      [
        rawHistId,
        id,
        idx,
        String(rec.sessionTitle || ''),
        String(rec.date || ''),
        toOptNum(rec.height),
        toNum(rec.weight, 0),
        toNum(rec.waist, 0),
        toNum(rec.hip, 0),
        Math.round(toNum(rec.pushUps, 0)),
        Math.round(toNum(rec.curlsUp, 0)),
        toOptNum(rec.plankSeconds) !== null ? Math.round(toNum(rec.plankSeconds, 0)) : null,
        toNum(rec.threeRmWeight, 0),
        Math.max(1, Math.min(30, Math.round(toNum(rec.threeRmReps, 3) || 3))),
        toOptStr(rec.threeRmExercise),
        toOptNum(rec.cindyRounds) !== null ? Math.round(toNum(rec.cindyRounds, 0)) : null,
        toOptNum(rec.cindyExtraReps) !== null ? Math.round(toNum(rec.cindyExtraReps, 0)) : null,
        toOptNum(rec.ymcaRecoveryHeartRate) !== null ? Math.round(toNum(rec.ymcaRecoveryHeartRate, 0)) : null,
        toOptNum(rec.limbLengthRight),
        toOptNum(rec.limbLengthLeft),
        toNum(rec.anteriorRight, 0),
        toNum(rec.anteriorLeft, 0),
        toNum(rec.posteromedialRight, 0),
        toNum(rec.posteromedialLeft, 0),
        toNum(rec.posterolateralRight, 0),
        toNum(rec.posterolateralLeft, 0),
        Boolean(histIgnored.bodyComposition),
        Boolean(histIgnored.pushUps),
        Boolean(histIgnored.curlsUp),
        Boolean(histIgnored.strength),
        Boolean(histIgnored.cindy),
        Boolean(histIgnored.yBalance),
        Boolean(histIgnored.imu),
        toOptStr(rec.notes),
      ]
    );
    await upsertFmsTable(conn, 'athlete_history_fms', 'history_id', rawHistId, rec.fms);
    await upsertImuTable(conn, 'athlete_history_imu', 'history_id', rawHistId, rec.imu);
    await upsertRecoveryTable(conn, 'athlete_history_recovery', 'history_id', rawHistId, rec.recovery);
  }
}

export async function fetchAllAthletesNormalized(pool: MysqlPool): Promise<Record<string, unknown>[]> {
  const [athleteRows] = await pool.query<MysqlRow[]>(
    `SELECT
      id, name, age, gender, assessment_date, sport_role, profile_image, notes,
      height_cm, weight_kg, waist_cm, hip_cm,
      push_ups, curls_up, plank_seconds, three_rm_weight, three_rm_reps, three_rm_exercise,
      cindy_rounds, cindy_extra_reps, ymca_recovery_hr,
      limb_length_right_cm, limb_length_left_cm,
      anterior_right_cm, anterior_left_cm,
      posteromedial_right_cm, posteromedial_left_cm,
      posterolateral_right_cm, posterolateral_left_cm,
      ignore_body_composition, ignore_push_ups, ignore_curls_up, ignore_strength,
      ignore_cindy, ignore_y_balance, ignore_imu
     FROM athletes
     ORDER BY updated_at DESC`
  );

  if (athleteRows.length === 0) return [];

  const [fmsRows] = await pool.query<MysqlRow[]>('SELECT * FROM athlete_fms');
  const [postureRows] = await pool.query<MysqlRow[]>('SELECT * FROM athlete_posture');
  const [imuRows] = await pool.query<MysqlRow[]>('SELECT * FROM athlete_imu');
  const [recRows] = await pool.query<MysqlRow[]>('SELECT * FROM athlete_recovery');
  const [histRows] = await pool.query<MysqlRow[]>(
    'SELECT * FROM athlete_history ORDER BY athlete_id ASC, session_order ASC, created_at ASC'
  );
  const [histFmsRows] = await pool.query<MysqlRow[]>('SELECT * FROM athlete_history_fms');
  const [histImuRows] = await pool.query<MysqlRow[]>('SELECT * FROM athlete_history_imu');
  const [histRecRows] = await pool.query<MysqlRow[]>('SELECT * FROM athlete_history_recovery');

  const fmsMap = new Map<string, MysqlRow>();
  for (const r of fmsRows) fmsMap.set(String(r.athlete_id), r);

  const postureMap = new Map<string, MysqlRow>();
  for (const r of postureRows) postureMap.set(String(r.athlete_id), r);

  const imuMap = new Map<string, MysqlRow>();
  for (const r of imuRows) imuMap.set(String(r.athlete_id), r);

  const recMap = new Map<string, MysqlRow>();
  for (const r of recRows) recMap.set(String(r.athlete_id), r);

  const histFmsMap = new Map<string, MysqlRow>();
  for (const r of histFmsRows) histFmsMap.set(String(r.history_id), r);

  const histImuMap = new Map<string, MysqlRow>();
  for (const r of histImuRows) histImuMap.set(String(r.history_id), r);

  const histRecMap = new Map<string, MysqlRow>();
  for (const r of histRecRows) histRecMap.set(String(r.history_id), r);

  const historyByAthlete = new Map<string, Record<string, unknown>[]>();
  for (const h of histRows) {
    const aid = String(h.athlete_id);
    const hid = String(h.id);
    const item: Record<string, unknown> = {
      id: hid,
      sessionTitle: String(h.session_title || ''),
      date: String(h.assessment_date || ''),
      weight: Number(h.weight_kg || 0),
      waist: Number(h.waist_cm || 0),
      hip: Number(h.hip_cm || 0),
      pushUps: Number(h.push_ups || 0),
      curlsUp: Number(h.curls_up || 0),
      threeRmWeight: Number(h.three_rm_weight || 0),
      threeRmReps: h.three_rm_reps !== null && h.three_rm_reps !== undefined ? Number(h.three_rm_reps) : 3,
      anteriorRight: Number(h.anterior_right_cm || 0),
      anteriorLeft: Number(h.anterior_left_cm || 0),
      posteromedialRight: Number(h.posteromedial_right_cm || 0),
      posteromedialLeft: Number(h.posteromedial_left_cm || 0),
      posterolateralRight: Number(h.posterolateral_right_cm || 0),
      posterolateralLeft: Number(h.posterolateral_left_cm || 0),
    };
    if (h.height_cm !== null && h.height_cm !== undefined) item.height = Number(h.height_cm);
    if (h.plank_seconds !== null && h.plank_seconds !== undefined) item.plankSeconds = Number(h.plank_seconds);
    if (h.three_rm_exercise !== null && h.three_rm_exercise !== undefined) item.threeRmExercise = String(h.three_rm_exercise);
    if (h.cindy_rounds !== null && h.cindy_rounds !== undefined) item.cindyRounds = Number(h.cindy_rounds);
    if (h.cindy_extra_reps !== null && h.cindy_extra_reps !== undefined) item.cindyExtraReps = Number(h.cindy_extra_reps);
    if (h.ymca_recovery_hr !== null && h.ymca_recovery_hr !== undefined) item.ymcaRecoveryHeartRate = Number(h.ymca_recovery_hr);
    if (h.limb_length_right_cm !== null && h.limb_length_right_cm !== undefined) item.limbLengthRight = Number(h.limb_length_right_cm);
    if (h.limb_length_left_cm !== null && h.limb_length_left_cm !== undefined) item.limbLengthLeft = Number(h.limb_length_left_cm);
    if (h.notes !== null && h.notes !== undefined) item.notes = String(h.notes);

    const hfms = mapFmsRow(histFmsMap.get(hid));
    if (hfms) item.fms = hfms;
    const himu = mapImuRow(histImuMap.get(hid));
    if (himu) item.imu = himu;
    const hrec = mapRecoveryRow(histRecMap.get(hid));
    if (hrec) item.recovery = hrec;
    const hign = mapIgnoredFlags(h);
    if (hign) item.ignoredTests = hign;

    const list = historyByAthlete.get(aid) || [];
    list.push(item);
    historyByAthlete.set(aid, list);
  }

  return athleteRows.map(row => {
    const aid = String(row.id);
    const out: Record<string, unknown> = {
      id: aid,
      name: String(row.name || ''),
      age: Number(row.age || 0),
      gender: row.gender === 'female' ? 'female' : 'male',
      date: String(row.assessment_date || ''),
      height: Number(row.height_cm || 0),
      weight: Number(row.weight_kg || 0),
      waist: Number(row.waist_cm || 0),
      hip: Number(row.hip_cm || 0),
      pushUps: Number(row.push_ups || 0),
      curlsUp: Number(row.curls_up || 0),
      threeRmWeight: Number(row.three_rm_weight || 0),
      threeRmReps: row.three_rm_reps !== null && row.three_rm_reps !== undefined ? Number(row.three_rm_reps) : 3,
      threeRmExercise: String(row.three_rm_exercise || ''),
      limbLengthRight: Number(row.limb_length_right_cm || 0),
      limbLengthLeft: Number(row.limb_length_left_cm || 0),
      anteriorRight: Number(row.anterior_right_cm || 0),
      anteriorLeft: Number(row.anterior_left_cm || 0),
      posteromedialRight: Number(row.posteromedial_right_cm || 0),
      posteromedialLeft: Number(row.posteromedial_left_cm || 0),
      posterolateralRight: Number(row.posterolateral_right_cm || 0),
      posterolateralLeft: Number(row.posterolateral_left_cm || 0),
    };

    if (row.sport_role !== null && row.sport_role !== undefined) out.sportRole = String(row.sport_role);
    if (row.profile_image !== null && row.profile_image !== undefined) out.profileImage = String(row.profile_image);
    if (row.notes !== null && row.notes !== undefined) out.notes = String(row.notes);
    if (row.plank_seconds !== null && row.plank_seconds !== undefined) out.plankSeconds = Number(row.plank_seconds);
    if (row.cindy_rounds !== null && row.cindy_rounds !== undefined) out.cindyRounds = Number(row.cindy_rounds);
    if (row.cindy_extra_reps !== null && row.cindy_extra_reps !== undefined) out.cindyExtraReps = Number(row.cindy_extra_reps);
    if (row.ymca_recovery_hr !== null && row.ymca_recovery_hr !== undefined) out.ymcaRecoveryHeartRate = Number(row.ymca_recovery_hr);

    const fms = mapFmsRow(fmsMap.get(aid));
    if (fms) out.fms = fms;
    const posture = mapPostureRow(postureMap.get(aid));
    if (posture) out.posture = posture;
    const imu = mapImuRow(imuMap.get(aid));
    if (imu) out.imu = imu;
    const rec = mapRecoveryRow(recMap.get(aid));
    if (rec) out.recovery = rec;
    const ign = mapIgnoredFlags(row);
    if (ign) out.ignoredTests = ign;

    const history = historyByAthlete.get(aid);
    if (history && history.length > 0) out.history = history;

    return out;
  });
}
