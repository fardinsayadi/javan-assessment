import { MysqlConnection, MysqlPool, MysqlRow } from '../db';

type Queryable = MysqlPool | MysqlConnection;

export interface YBalanceFlagItem {
  source: string;
  level: 'HIGH' | 'MODERATE' | 'LOW';
  message: string;
}

export interface NormalizedYBalanceInput {
  id: string;
  athleteId: string;
  category?: string;
  date: string;
  limbLengthRightCm: number;
  limbLengthLeftCm: number;
  anteriorRightCm: number;
  anteriorLeftCm: number;
  posteromedialRightCm: number;
  posteromedialLeftCm: number;
  posterolateralRightCm: number;
  posterolateralLeftCm: number;
  compositeRightPct: number;
  compositeLeftPct: number;
  anteriorAsymmetryCm: number;
  posteromedialAsymmetryCm: number;
  posterolateralAsymmetryCm: number;
  riskLevel: 'GREEN' | 'YELLOW' | 'RED';
  notes?: string | null;
  flags?: YBalanceFlagItem[];
  createdBy: string | null;
}

export async function insertYBalanceNormalized(conn: Queryable, input: NormalizedYBalanceInput): Promise<void> {
  await conn.query(
    `INSERT INTO y_balance_assessments (
      id, athlete_id, category, assessment_date,
      limb_length_right_cm, limb_length_left_cm,
      anterior_right_cm, anterior_left_cm,
      posteromedial_right_cm, posteromedial_left_cm,
      posterolateral_right_cm, posterolateral_left_cm,
      composite_right_pct, composite_left_pct,
      anterior_asymmetry_cm, posteromedial_asymmetry_cm, posterolateral_asymmetry_cm,
      risk_level, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      assessment_date = VALUES(assessment_date),
      limb_length_right_cm = VALUES(limb_length_right_cm),
      limb_length_left_cm = VALUES(limb_length_left_cm),
      anterior_right_cm = VALUES(anterior_right_cm),
      anterior_left_cm = VALUES(anterior_left_cm),
      posteromedial_right_cm = VALUES(posteromedial_right_cm),
      posteromedial_left_cm = VALUES(posteromedial_left_cm),
      posterolateral_right_cm = VALUES(posterolateral_right_cm),
      posterolateral_left_cm = VALUES(posterolateral_left_cm),
      composite_right_pct = VALUES(composite_right_pct),
      composite_left_pct = VALUES(composite_left_pct),
      anterior_asymmetry_cm = VALUES(anterior_asymmetry_cm),
      posteromedial_asymmetry_cm = VALUES(posteromedial_asymmetry_cm),
      posterolateral_asymmetry_cm = VALUES(posterolateral_asymmetry_cm),
      risk_level = VALUES(risk_level),
      notes = VALUES(notes)`,
    [
      input.id,
      input.athleteId,
      input.category || 'biomechanics',
      input.date,
      input.limbLengthRightCm,
      input.limbLengthLeftCm,
      input.anteriorRightCm,
      input.anteriorLeftCm,
      input.posteromedialRightCm,
      input.posteromedialLeftCm,
      input.posterolateralRightCm,
      input.posterolateralLeftCm,
      input.compositeRightPct,
      input.compositeLeftPct,
      input.anteriorAsymmetryCm,
      input.posteromedialAsymmetryCm,
      input.posterolateralAsymmetryCm,
      input.riskLevel,
      input.notes ?? null,
      input.createdBy,
    ]
  );

  await conn.query('DELETE FROM y_balance_flags WHERE y_balance_id = ?', [input.id]);
  for (const flag of input.flags || []) {
    if (!flag?.message) continue;
    const level = ['HIGH', 'MODERATE', 'LOW'].includes(flag.level) ? flag.level : 'LOW';
    await conn.query(
      'INSERT INTO y_balance_flags (y_balance_id, source, level, message) VALUES (?, ?, ?, ?)',
      [input.id, String(flag.source || 'y_balance').slice(0, 120), level, String(flag.message)]
    );
  }
}

export async function fetchYBalanceNormalized(pool: MysqlPool, athleteId?: string): Promise<Record<string, unknown>[]> {
  const [rows] = athleteId
    ? await pool.query<MysqlRow[]>(
        `SELECT * FROM y_balance_assessments WHERE athlete_id = ? ORDER BY created_at DESC`,
        [athleteId]
      )
    : await pool.query<MysqlRow[]>(
        `SELECT * FROM y_balance_assessments ORDER BY created_at DESC LIMIT 200`
      );

  if (rows.length === 0) return [];

  const ids = rows.map(r => String(r.id));
  const placeholders = ids.map(() => '?').join(',');
  const [flagRows] = await pool.query<MysqlRow[]>(
    `SELECT y_balance_id, source, level, message FROM y_balance_flags WHERE y_balance_id IN (${placeholders}) ORDER BY id ASC`,
    ids
  );

  const flagsMap = new Map<string, YBalanceFlagItem[]>();
  for (const r of flagRows) {
    const yid = String(r.y_balance_id);
    const list = flagsMap.get(yid) || [];
    const level = (['HIGH', 'MODERATE', 'LOW'].includes(String(r.level)) ? String(r.level) : 'LOW') as
      | 'HIGH'
      | 'MODERATE'
      | 'LOW';
    list.push({
      source: String(r.source || 'y_balance'),
      level,
      message: String(r.message || ''),
    });
    flagsMap.set(yid, list);
  }

  return rows.map(r => {
    const yid = String(r.id);
    return {
      id: yid,
      athleteId: String(r.athlete_id),
      category: String(r.category || 'biomechanics'),
      date: String(r.assessment_date || ''),
      limbLengthRightCm: Number(r.limb_length_right_cm || 0),
      limbLengthLeftCm: Number(r.limb_length_left_cm || 0),
      anteriorRightCm: Number(r.anterior_right_cm || 0),
      anteriorLeftCm: Number(r.anterior_left_cm || 0),
      posteromedialRightCm: Number(r.posteromedial_right_cm || 0),
      posteromedialLeftCm: Number(r.posteromedial_left_cm || 0),
      posterolateralRightCm: Number(r.posterolateral_right_cm || 0),
      posterolateralLeftCm: Number(r.posterolateral_left_cm || 0),
      compositeRightPct: Number(r.composite_right_pct || 0),
      compositeLeftPct: Number(r.composite_left_pct || 0),
      anteriorAsymmetryCm: Number(r.anterior_asymmetry_cm || 0),
      posteromedialAsymmetryCm: Number(r.posteromedial_asymmetry_cm || 0),
      posterolateralAsymmetryCm: Number(r.posterolateral_asymmetry_cm || 0),
      riskLevel: String(r.risk_level || 'GREEN'),
      notes: r.notes !== null && r.notes !== undefined ? String(r.notes) : '',
      flags: flagsMap.get(yid) || [],
      createdAt: r.created_at,
    };
  });
}
