import fs from 'node:fs/promises';
import path from 'node:path';
import { runMigrations } from './migrations/001_normalize_schema';

export type MysqlRow = Record<string, unknown>;

export interface MysqlConnection {
  query<T = MysqlRow[]>(sql: string, values?: unknown[]): Promise<[T, unknown]>;
  beginTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  release(): void;
}

export interface MysqlPool {
  query<T = MysqlRow[]>(sql: string, values?: unknown[]): Promise<[T, unknown]>;
  getConnection(): Promise<MysqlConnection>;
  end(): Promise<void>;
}

const DEFAULT_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS coaches (
  id CHAR(36) PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  display_name VARCHAR(200) NOT NULL,
  password_hash TEXT NOT NULL,
  role ENUM('coach', 'head_coach') NOT NULL DEFAULT 'coach',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS athletes (
  id VARCHAR(120) PRIMARY KEY,
  data JSON NOT NULL,
  created_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT athletes_created_by_fk FOREIGN KEY (created_by) REFERENCES coaches(id) ON DELETE SET NULL,
  INDEX athletes_updated_at_idx (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assessments (
  id VARCHAR(120) PRIMARY KEY,
  athlete_id VARCHAR(120) NULL,
  tracking_code VARCHAR(32) NULL UNIQUE,
  status ENUM('PENDING', 'APPROVED', 'REFERRAL_NEEDED', 'CONDITIONAL') NOT NULL DEFAULT 'PENDING',
  data JSON NOT NULL,
  risk_level ENUM('GREEN', 'YELLOW', 'RED') NOT NULL DEFAULT 'GREEN',
  bmi DECIMAL(5,2) NULL,
  created_by CHAR(36) NULL,
  reviewed_by CHAR(36) NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT assessments_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE SET NULL,
  CONSTRAINT assessments_created_by_fk FOREIGN KEY (created_by) REFERENCES coaches(id) ON DELETE SET NULL,
  CONSTRAINT assessments_reviewed_by_fk FOREIGN KEY (reviewed_by) REFERENCES coaches(id) ON DELETE SET NULL,
  INDEX assessments_risk_level_idx (risk_level),
  INDEX assessments_status_idx (status),
  INDEX assessments_created_at_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rehab_cases (
  id VARCHAR(36) PRIMARY KEY,
  athlete_name VARCHAR(120) NOT NULL,
  athlete_age INT NULL,
  athlete_gender ENUM('male', 'female') NULL,
  body_region VARCHAR(80) NOT NULL,
  injured_structure VARCHAR(120) NULL,
  side ENUM('left', 'right', 'bilateral') NOT NULL DEFAULT 'right',
  severity_grade ENUM('grade_1', 'grade_2', 'grade_3', 'post_op') NOT NULL,
  mechanism ENUM('contact', 'non_contact', 'overuse') NOT NULL DEFAULT 'non_contact',
  injury_date_jalali VARCHAR(20) NOT NULL,
  current_phase TINYINT NOT NULL DEFAULT 1,
  status ENUM('active', 'rts_cleared', 'closed') NOT NULL DEFAULT 'active',
  red_flags JSON NULL,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX rehab_cases_status_idx (status),
  INDEX rehab_cases_updated_at_idx (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rehab_logs (
  id VARCHAR(36) PRIMARY KEY,
  case_id VARCHAR(36) NOT NULL,
  log_date_jalali VARCHAR(20) NOT NULL,
  pain_rest TINYINT NOT NULL DEFAULT 0,
  pain_activity TINYINT NOT NULL DEFAULT 0,
  swelling_level ENUM('none', 'mild', 'moderate', 'severe') NOT NULL DEFAULT 'none',
  rom_affected DECIMAL(5,1) NULL,
  rom_healthy DECIMAL(5,1) NULL,
  lsi_percent DECIMAL(5,2) NULL,
  psych_readiness TINYINT NULL,
  phase_at_log TINYINT NOT NULL DEFAULT 1,
  coach_note TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT rehab_logs_case_fk FOREIGN KEY (case_id) REFERENCES rehab_cases(id) ON DELETE CASCADE,
  INDEX rehab_logs_case_idx (case_id),
  INDEX rehab_logs_created_at_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

let poolPromise: Promise<MysqlPool> | null = null;

export function databaseConfig() {
  const database = (process.env.MYSQL_DATABASE || 'fitness_readiness').trim();
  if (!/^[A-Za-z0-9_$-]+$/.test(database)) {
    throw new Error(`نام دیتابیس '${database}' معتبر نیست. نام دیتابیس فقط شامل حروف انگلیسی، اعداد، خط تیره و زیرخط مجاز است.`);
  }
  return {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database,
    waitForConnections: true,
    connectionLimit: Number(process.env.DATABASE_POOL_SIZE || 10),
    charset: 'utf8mb4',
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    ssl: process.env.DATABASE_SSL === 'true' ? {} : undefined,
  };
}

async function loadMysql() {
  const moduleName = 'mysql2/promise';
  return await import(moduleName) as {
    createConnection(config: object): Promise<{query(sql: string): Promise<unknown>; end(): Promise<void>}>;
    createPool(config: object): MysqlPool;
  };
}

export async function getPool(): Promise<MysqlPool> {
  if (!poolPromise) {
    poolPromise = (async () => {
      const mysql = await loadMysql();
      return mysql.createPool(databaseConfig());
    })();
  }
  return poolPromise;
}

async function getSchemaSql(): Promise<string> {
  const candidatePaths = [
    path.join(process.cwd(), 'server', 'schema.sql'),
    path.join(process.cwd(), 'schema.sql'),
    path.join(__dirname, 'schema.sql'),
    path.join(__dirname, '..', 'server', 'schema.sql'),
  ];
  for (const candidate of candidatePaths) {
    try {
      return await fs.readFile(candidate, 'utf8');
    } catch {
      // Continue to next candidate
    }
  }
  return DEFAULT_SCHEMA_SQL;
}

export async function initializeDatabase(maxRetries = 5, retryDelayMs = 2000): Promise<void> {
  let attempt = 0;
  while (true) {
    attempt++;
    try {
      await runDatabaseInit();
      return;
    } catch (error: any) {
      const isConnectionError =
        error?.code === 'ECONNREFUSED' ||
        error?.code === 'ETIMEDOUT' ||
        error?.code === 'PROTOCOL_CONNECTION_LOST';

      if (isConnectionError && attempt < maxRetries) {
        console.warn(`[DB] تلاش برای اتصال به MySQL ناموفق بود (${attempt}/${maxRetries}): ${error.message}. تلاش مجدد در ${retryDelayMs / 1000} ثانیه...`);
        await new Promise(resolve => setTimeout(resolve, retryDelayMs));
        continue;
      }
      throw error;
    }
  }
}

async function runDatabaseInit(): Promise<void> {
  const mysql = await loadMysql();
  const config = databaseConfig();

  // Step 1: Attempt direct connection to the target database (recommended for shared hosts / cPanel)
  let directConnectionWorked = false;
  try {
    const testConn = await mysql.createConnection(config);
    await testConn.query('SELECT 1');
    await testConn.end();
    directConnectionWorked = true;
  } catch (error: any) {
    if (error?.code === 'ER_BAD_DB_ERROR') {
      // Database does not exist yet. Try to create it if credentials allow.
      try {
        console.log(`[DB] دیتابیس '${config.database}' یافت نشد. در حال ساخت خودکار دیتابیس...`);
        const bootstrap = await mysql.createConnection({...config, database: undefined});
        await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        await bootstrap.end();
        console.log(`[DB] دیتابیس '${config.database}' با موفقیت ساخته شد.`);
      } catch (createErr: any) {
        throw new Error(
          `دیتابیس '${config.database}' وجود ندارد و کاربر دسترسی ساخت دیتابیس ندارد (${createErr.message}). لطفاً دیتابیس را ابتدا در کنترل‌پنل هاست خود بسازید.`
        );
      }
    } else {
      throw error;
    }
  }

  // Step 2: Ensure schema tables exist
  const schema = await getSchemaSql();
  const statements = schema
    .split(';')
    .map(statement => statement.trim())
    .filter(Boolean);

  const pool = await getPool();
  for (const statement of statements) {
    await pool.query(statement);
  }

  // Step 3: Run schema migrations/checks safely
  try {
    const [activeColumn] = await pool.query<Array<Record<string, unknown>>>("SHOW COLUMNS FROM coaches LIKE 'is_active'");
    if (activeColumn.length === 0) {
      await pool.query('ALTER TABLE coaches ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE AFTER role');
    }
  } catch (migErr) {
    console.warn('[DB] هشدار در بررسی ستون is_active:', migErr);
  }

  // Step 4: Run versioned idempotent schema migrations (JSON -> normalized relational schema)
  await runMigrations(pool);

  // Step 5: Guarantee rehabilitation tables exist even on pre-existing databases
  await pool.query(`
    CREATE TABLE IF NOT EXISTS rehab_cases (
      id VARCHAR(36) PRIMARY KEY,
      athlete_name VARCHAR(120) NOT NULL,
      athlete_age INT NULL,
      athlete_gender ENUM('male', 'female') NULL,
      body_region VARCHAR(80) NOT NULL,
      injured_structure VARCHAR(120) NULL,
      side ENUM('left', 'right', 'bilateral') NOT NULL DEFAULT 'right',
      severity_grade ENUM('grade_1', 'grade_2', 'grade_3', 'post_op') NOT NULL,
      mechanism ENUM('contact', 'non_contact', 'overuse') NOT NULL DEFAULT 'non_contact',
      injury_date_jalali VARCHAR(20) NOT NULL,
      current_phase TINYINT NOT NULL DEFAULT 1,
      status ENUM('active', 'rts_cleared', 'closed') NOT NULL DEFAULT 'active',
      red_flags JSON NULL,
      notes TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX rehab_cases_status_idx (status),
      INDEX rehab_cases_updated_at_idx (updated_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS rehab_logs (
      id VARCHAR(36) PRIMARY KEY,
      case_id VARCHAR(36) NOT NULL,
      log_date_jalali VARCHAR(20) NOT NULL,
      pain_rest TINYINT NOT NULL DEFAULT 0,
      pain_activity TINYINT NOT NULL DEFAULT 0,
      swelling_level ENUM('none', 'mild', 'moderate', 'severe') NOT NULL DEFAULT 'none',
      rom_affected DECIMAL(5,1) NULL,
      rom_healthy DECIMAL(5,1) NULL,
      lsi_percent DECIMAL(5,2) NULL,
      psych_readiness TINYINT NULL,
      phase_at_log TINYINT NOT NULL DEFAULT 1,
      coach_note TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT rehab_logs_case_fk FOREIGN KEY (case_id) REFERENCES rehab_cases(id) ON DELETE CASCADE,
      INDEX rehab_logs_case_idx (case_id),
      INDEX rehab_logs_created_at_idx (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS athlete_posture (
      athlete_id VARCHAR(120) PRIMARY KEY,
      data JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT athlete_posture_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}
