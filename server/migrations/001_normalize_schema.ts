import { MysqlPool, MysqlRow } from '../db';
import { upsertAthlete } from '../repositories/athleteRepo';
import { insertAssessmentNormalized } from '../repositories/assessmentRepo';
import { insertYBalanceNormalized } from '../repositories/yBalanceRepo';

const MIGRATION_VERSION = '001_normalize_schema';
const MIGRATION_DESC = 'Normalize JSON columns in athletes, assessments, and y_balance_assessments into typed columns and relational tables';

async function hasColumn(pool: MysqlPool, table: string, column: string): Promise<boolean> {
  const [rows] = await pool.query<MysqlRow[]>(`SHOW COLUMNS FROM \`${table}\` LIKE ?`, [column]);
  return rows.length > 0;
}

async function ensureColumn(pool: MysqlPool, table: string, column: string, definition: string): Promise<void> {
  if (!(await hasColumn(pool, table, column))) {
    await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  }
}

async function ensureIndex(pool: MysqlPool, table: string, indexName: string, columnsSql: string): Promise<void> {
  const [rows] = await pool.query<MysqlRow[]>(`SHOW INDEX FROM \`${table}\` WHERE Key_name = ?`, [indexName]);
  if (rows.length === 0) {
    await pool.query(`ALTER TABLE \`${table}\` ADD INDEX \`${indexName}\` (${columnsSql})`);
  }
}

function parseJsonSafe(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

export async function runMigrations(pool: MysqlPool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(64) PRIMARY KEY,
      description VARCHAR(255) NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [existing] = await pool.query<MysqlRow[]>(
    'SELECT version FROM schema_migrations WHERE version = ?',
    [MIGRATION_VERSION]
  );
  if (existing.length > 0) {
    await runMigration002StrengthReps(pool);
    return;
  }

  console.log(`[DB] اجرای مایگریشن ${MIGRATION_VERSION}...`);

  // 1. Ensure all normalized columns exist on athletes
  const athleteColumns: Array<[string, string]> = [
    ['name', "VARCHAR(200) NOT NULL DEFAULT ''"],
    ['age', 'DECIMAL(5,2) NOT NULL DEFAULT 0'],
    ['gender', "ENUM('male', 'female') NOT NULL DEFAULT 'male'"],
    ['assessment_date', "VARCHAR(50) NOT NULL DEFAULT ''"],
    ['sport_role', 'VARCHAR(120) NULL'],
    ['profile_image', 'LONGTEXT NULL'],
    ['notes', 'TEXT NULL'],
    ['height_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['weight_kg', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['waist_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['hip_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['push_ups', 'INT NOT NULL DEFAULT 0'],
    ['curls_up', 'INT NOT NULL DEFAULT 0'],
    ['plank_seconds', 'INT NULL'],
    ['three_rm_weight', 'DECIMAL(7,2) NOT NULL DEFAULT 0'],
    ['three_rm_exercise', "VARCHAR(200) NOT NULL DEFAULT ''"],
    ['cindy_rounds', 'INT NULL'],
    ['cindy_extra_reps', 'INT NULL'],
    ['ymca_recovery_hr', 'INT NULL'],
    ['limb_length_right_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['limb_length_left_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['anterior_right_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['anterior_left_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posteromedial_right_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posteromedial_left_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posterolateral_right_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posterolateral_left_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['ignore_body_composition', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['ignore_push_ups', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['ignore_curls_up', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['ignore_strength', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['ignore_cindy', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['ignore_y_balance', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['ignore_imu', 'BOOLEAN NOT NULL DEFAULT FALSE'],
  ];
  for (const [col, def] of athleteColumns) {
    await ensureColumn(pool, 'athletes', col, def);
  }
  await ensureIndex(pool, 'athletes', 'athletes_created_by_idx', 'created_by');
  await ensureIndex(pool, 'athletes', 'athletes_assessment_date_idx', 'assessment_date');
  await ensureIndex(pool, 'athletes', 'athletes_name_idx', 'name');

  // 2. Ensure all normalized columns exist on assessments
  const assessmentColumns: Array<[string, string]> = [
    ['category', "VARCHAR(40) NOT NULL DEFAULT 'health_screening'"],
    ['tracking_code', 'VARCHAR(32) NULL UNIQUE'],
    ['status', "ENUM('PENDING', 'APPROVED', 'REFERRAL_NEEDED', 'CONDITIONAL') NOT NULL DEFAULT 'PENDING'"],
    ['bmi_category', 'VARCHAR(100) NULL'],
    ['full_name', "VARCHAR(200) NOT NULL DEFAULT ''"],
    ['gender', "VARCHAR(20) NOT NULL DEFAULT ''"],
    ['phone', "VARCHAR(50) NOT NULL DEFAULT ''"],
    ['birth_date', "VARCHAR(50) NOT NULL DEFAULT ''"],
    ['age', 'DECIMAL(5,2) NULL'],
    ['height_cm', 'DECIMAL(6,2) NULL'],
    ['weight_kg', 'DECIMAL(6,2) NULL'],
    ['doctor_name', "VARCHAR(200) NOT NULL DEFAULT ''"],
    ['doctor_phone', "VARCHAR(50) NOT NULL DEFAULT ''"],
    ['physiotherapist_name', "VARCHAR(200) NOT NULL DEFAULT ''"],
    ['occupation', "VARCHAR(200) NOT NULL DEFAULT ''"],
    ['special_shoes', "VARCHAR(200) NOT NULL DEFAULT ''"],
    ['prolonged_sitting', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['repetitive_movement', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['repetitive_movement_desc', 'TEXT NULL'],
    ['stress_level', 'INT NULL'],
    ['recreation', "VARCHAR(255) NOT NULL DEFAULT ''"],
    ['injury_type', "VARCHAR(255) NOT NULL DEFAULT ''"],
    ['injury_occurrence_time', "VARCHAR(120) NOT NULL DEFAULT ''"],
    ['injury_has_symptoms', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['had_surgery', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ['surgery_type', "VARCHAR(255) NOT NULL DEFAULT ''"],
    ['surgery_date', "VARCHAR(80) NOT NULL DEFAULT ''"],
    ['risk_title', "VARCHAR(255) NOT NULL DEFAULT ''"],
    ['risk_recommendation', 'TEXT NULL'],
    ['positive_parq_count', 'INT NOT NULL DEFAULT 0'],
    ['signature', 'LONGTEXT NULL'],
    ['trainer_name', 'VARCHAR(200) NULL'],
    ['trainer_notes', 'TEXT NULL'],
    ['trainer_decision', 'VARCHAR(500) NULL'],
    ['reviewed_by', 'CHAR(36) NULL'],
    ['reviewed_at', 'TIMESTAMP NULL'],
  ];
  for (const [col, def] of assessmentColumns) {
    await ensureColumn(pool, 'assessments', col, def);
  }
  await ensureIndex(pool, 'assessments', 'assessments_athlete_idx', 'athlete_id');
  await ensureIndex(pool, 'assessments', 'assessments_created_by_idx', 'created_by');
  await ensureIndex(pool, 'assessments', 'assessments_reviewed_by_idx', 'reviewed_by');
  await ensureIndex(pool, 'assessments', 'assessments_category_idx', 'category');
  await ensureIndex(pool, 'assessments', 'assessments_full_name_idx', 'full_name');
  await ensureIndex(pool, 'assessments', 'assessments_phone_idx', 'phone');

  // 3. Ensure all normalized columns exist on y_balance_assessments
  const yBalanceColumns: Array<[string, string]> = [
    ['assessment_date', "VARCHAR(50) NOT NULL DEFAULT ''"],
    ['limb_length_right_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['limb_length_left_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['anterior_right_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['anterior_left_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posteromedial_right_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posteromedial_left_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posterolateral_right_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posterolateral_left_cm', 'DECIMAL(6,2) NOT NULL DEFAULT 0'],
    ['posteromedial_asymmetry_cm', 'DECIMAL(5,2) NOT NULL DEFAULT 0'],
    ['posterolateral_asymmetry_cm', 'DECIMAL(5,2) NOT NULL DEFAULT 0'],
    ['notes', 'TEXT NULL'],
  ];
  for (const [col, def] of yBalanceColumns) {
    await ensureColumn(pool, 'y_balance_assessments', col, def);
  }
  await ensureIndex(pool, 'y_balance_assessments', 'y_balance_date_idx', 'assessment_date');
  await ensureIndex(pool, 'y_balance_assessments', 'y_balance_created_by_idx', 'created_by');

  // 4. Transactional data migration from legacy JSON columns (if present)
  const athletesHasData = await hasColumn(pool, 'athletes', 'data');
  const yBalanceHasData = await hasColumn(pool, 'y_balance_assessments', 'data');
  const assessmentsHasData = await hasColumn(pool, 'assessments', 'data');

  // Relax legacy JSON NOT NULL / CHECK constraints before upserting into normalized columns
  if (athletesHasData) {
    await pool.query('ALTER TABLE athletes MODIFY COLUMN data LONGTEXT NULL');
  }
  if (yBalanceHasData) {
    await pool.query('ALTER TABLE y_balance_assessments MODIFY COLUMN data LONGTEXT NULL');
  }
  if (assessmentsHasData) {
    await pool.query('ALTER TABLE assessments MODIFY COLUMN data LONGTEXT NULL');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (athletesHasData) {
      const [rows] = await conn.query<MysqlRow[]>('SELECT id, data, created_by FROM athletes');
      for (const row of rows) {
        const parsed = parseJsonSafe(row.data);
        if (!parsed.id) parsed.id = String(row.id);
        await upsertAthlete(conn, parsed, row.created_by ? String(row.created_by) : null);
      }
      if (rows.length > 0) {
        console.log(`[DB] ${rows.length} رکورد ورزشکار به ساختار نرمال‌سازی‌شده منتقل شد.`);
      }
    }

    if (yBalanceHasData) {
      const [rows] = await conn.query<MysqlRow[]>(
        `SELECT id, athlete_id, category, data, composite_right_pct, composite_left_pct, anterior_asymmetry_cm, risk_level, created_by
         FROM y_balance_assessments`
      );
      for (const row of rows) {
        const d = parseJsonSafe(row.data);
        await insertYBalanceNormalized(conn, {
          id: String(row.id),
          athleteId: String(row.athlete_id),
          category: String(row.category || 'biomechanics'),
          date: String(d.date || ''),
          limbLengthRightCm: Number(d.limbLengthRightCm || 0),
          limbLengthLeftCm: Number(d.limbLengthLeftCm || 0),
          anteriorRightCm: Number(d.anteriorRightCm || 0),
          anteriorLeftCm: Number(d.anteriorLeftCm || 0),
          posteromedialRightCm: Number(d.posteromedialRightCm || 0),
          posteromedialLeftCm: Number(d.posteromedialLeftCm || 0),
          posterolateralRightCm: Number(d.posterolateralRightCm || 0),
          posterolateralLeftCm: Number(d.posterolateralLeftCm || 0),
          compositeRightPct: Number(row.composite_right_pct ?? d.compositeRightPct ?? 0),
          compositeLeftPct: Number(row.composite_left_pct ?? d.compositeLeftPct ?? 0),
          anteriorAsymmetryCm: Number(row.anterior_asymmetry_cm ?? d.anteriorAsymmetryCm ?? 0),
          posteromedialAsymmetryCm: Number(d.posteromedialAsymmetryCm || 0),
          posterolateralAsymmetryCm: Number(d.posterolateralAsymmetryCm || 0),
          riskLevel: (['GREEN', 'YELLOW', 'RED'].includes(String(row.risk_level))
            ? String(row.risk_level)
            : 'GREEN') as 'GREEN' | 'YELLOW' | 'RED',
          notes: d.notes ? String(d.notes) : null,
          flags: Array.isArray(d.flags)
            ? d.flags.map(f => {
                if (typeof f === 'string') {
                  return { source: 'y_balance', level: 'LOW' as const, message: f };
                }
                const obj = parseJsonSafe(f);
                const level = (['HIGH', 'MODERATE', 'LOW'].includes(String(obj.level)) ? String(obj.level) : 'LOW') as
                  | 'HIGH'
                  | 'MODERATE'
                  | 'LOW';
                return {
                  source: String(obj.source || 'y_balance'),
                  level,
                  message: String(obj.message || ''),
                };
              })
            : [],
          createdBy: row.created_by ? String(row.created_by) : null,
        });
      }
      if (rows.length > 0) {
        console.log(`[DB] ${rows.length} رکورد Y-Balance به ساختار نرمال‌سازی‌شده منتقل شد.`);
      }
    }

    if (assessmentsHasData) {
      const [rows] = await conn.query<MysqlRow[]>(
        `SELECT id, athlete_id, category, tracking_code, status, data, risk_level, bmi, created_by, reviewed_by
         FROM assessments`
      );
      for (const row of rows) {
        const d = parseJsonSafe(row.data);
        const bmiRes = parseJsonSafe(d.bmiResult);
        const riskRes = parseJsonSafe(d.riskResult);
        const review = d.review ? parseJsonSafe(d.review) : null;
        const medsRaw = Array.isArray(d.medications) ? d.medications : [];
        const medications = medsRaw
          .map(m => parseJsonSafe(m))
          .filter(m => m.name)
          .map(m => ({
            name: String(m.name || ''),
            dosage: String(m.dosage || ''),
            reason: String(m.reason || ''),
          }));

        await insertAssessmentNormalized(conn, {
          id: String(row.id),
          athleteId: row.athlete_id ? String(row.athlete_id) : null,
          category: String(row.category || 'health_screening'),
          trackingCode: row.tracking_code ? String(row.tracking_code) : null,
          status: (['PENDING', 'APPROVED', 'REFERRAL_NEEDED', 'CONDITIONAL'].includes(String(row.status))
            ? String(row.status)
            : 'PENDING') as 'PENDING' | 'APPROVED' | 'REFERRAL_NEEDED' | 'CONDITIONAL',
          riskLevel: (['GREEN', 'YELLOW', 'RED'].includes(String(row.risk_level))
            ? String(row.risk_level)
            : 'GREEN') as 'GREEN' | 'YELLOW' | 'RED',
          bmi: row.bmi !== null && row.bmi !== undefined ? Number(row.bmi) : null,
          bmiCategory: bmiRes.category ? String(bmiRes.category) : null,
          personal: parseJsonSafe(d.personal),
          parq: parseJsonSafe(d.parq),
          lifestyle: parseJsonSafe(d.lifestyle),
          injuries: parseJsonSafe(d.injuries),
          surgeries: parseJsonSafe(d.surgeries),
          medicalConditions: parseJsonSafe(d.medicalConditions),
          medications,
          signature: d.signature ? String(d.signature) : null,
          riskResult: {
            riskTitle: riskRes.riskTitle ? String(riskRes.riskTitle) : '',
            recommendation: riskRes.recommendation ? String(riskRes.recommendation) : '',
            positiveParqCount: Number(riskRes.positiveParqCount || 0),
            flags: Array.isArray(riskRes.flags)
              ? riskRes.flags.map(f => {
                  const obj = parseJsonSafe(f);
                  return { source: String(obj.source || ''), level: String(obj.level || 'LOW'), message: String(obj.message || '') };
                })
              : [],
            warnings: Array.isArray(riskRes.warnings)
              ? riskRes.warnings.map(f => {
                  const obj = parseJsonSafe(f);
                  return { source: String(obj.source || ''), level: String(obj.level || 'LOW'), message: String(obj.message || '') };
                })
              : [],
          },
          review: review
            ? {
                trainerName: review.trainerName ? String(review.trainerName) : undefined,
                trainerNotes: review.trainerNotes ? String(review.trainerNotes) : undefined,
                trainerDecision: review.trainerDecision ? String(review.trainerDecision) : undefined,
              }
            : null,
          createdBy: row.created_by ? String(row.created_by) : null,
          reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
        });
      }
      if (rows.length > 0) {
        console.log(`[DB] ${rows.length} رکورد ارزیابی سلامت به ساختار نرمال‌سازی‌شده منتقل شد.`);
      }
    }

    await conn.query(
      'INSERT INTO schema_migrations (version, description) VALUES (?, ?)',
      [MIGRATION_VERSION, MIGRATION_DESC]
    );

    await conn.commit();
  } catch (error) {
    try {
      await conn.rollback();
    } catch {
      // ignore rollback error
    }
    throw error;
  } finally {
    conn.release();
  }

  // 5. Drop legacy JSON columns cleanly now that data is safely migrated and committed
  if (athletesHasData) {
    await pool.query('ALTER TABLE athletes DROP COLUMN data');
  }
  if (yBalanceHasData) {
    await pool.query('ALTER TABLE y_balance_assessments DROP COLUMN data');
  }
  if (assessmentsHasData) {
    await pool.query('ALTER TABLE assessments DROP COLUMN data');
  }
  if (await hasColumn(pool, 'assessments', 'y_balance_data')) {
    await pool.query('ALTER TABLE assessments DROP COLUMN y_balance_data');
  }

  console.log(`[DB] مایگریشن ${MIGRATION_VERSION} با موفقیت کامل شد.`);
  await runMigration002StrengthReps(pool);
}

async function runMigration002StrengthReps(pool: MysqlPool): Promise<void> {
  const version = '002_add_strength_reps';
  const [done] = await pool.query<MysqlRow[]>('SELECT version FROM schema_migrations WHERE version = ?', [version]);
  if (done.length > 0) return;

  await ensureColumn(pool, 'athletes', 'three_rm_reps', 'INT NOT NULL DEFAULT 3');
  await ensureColumn(pool, 'athlete_history', 'three_rm_reps', 'INT NOT NULL DEFAULT 3');
  await pool.query('INSERT INTO schema_migrations (version, description) VALUES (?, ?)', [
    version,
    'Add three_rm_reps column for dynamic weight x reps 1RM estimation',
  ]);
  console.log(`[DB] مایگریشن ${version} با موفقیت کامل شد.`);
}
