CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  description VARCHAR(255) NOT NULL,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  name VARCHAR(200) NOT NULL DEFAULT '',
  age DECIMAL(5,2) NOT NULL DEFAULT 0,
  gender ENUM('male', 'female') NOT NULL DEFAULT 'male',
  assessment_date VARCHAR(50) NOT NULL DEFAULT '',
  sport_role VARCHAR(120) NULL,
  profile_image LONGTEXT NULL,
  notes TEXT NULL,
  height_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  weight_kg DECIMAL(6,2) NOT NULL DEFAULT 0,
  waist_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  hip_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  push_ups INT NOT NULL DEFAULT 0,
  curls_up INT NOT NULL DEFAULT 0,
  plank_seconds INT NULL,
  three_rm_weight DECIMAL(7,2) NOT NULL DEFAULT 0,
  three_rm_reps INT NOT NULL DEFAULT 3,
  three_rm_exercise VARCHAR(200) NOT NULL DEFAULT '',
  cindy_rounds INT NULL,
  cindy_extra_reps INT NULL,
  ymca_recovery_hr INT NULL,
  limb_length_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  limb_length_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  anterior_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  anterior_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posteromedial_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posteromedial_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posterolateral_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posterolateral_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  ignore_body_composition BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_push_ups BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_curls_up BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_strength BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_cindy BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_y_balance BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_imu BOOLEAN NOT NULL DEFAULT FALSE,
  created_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT athletes_created_by_fk FOREIGN KEY (created_by) REFERENCES coaches(id) ON DELETE SET NULL,
  INDEX athletes_updated_at_idx (updated_at),
  INDEX athletes_created_by_idx (created_by),
  INDEX athletes_assessment_date_idx (assessment_date),
  INDEX athletes_name_idx (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS athlete_fms (
  athlete_id VARCHAR(120) PRIMARY KEY,
  deep_squat TINYINT NULL,
  hurdle_step_right TINYINT NULL,
  hurdle_step_left TINYINT NULL,
  inline_lunge_right TINYINT NULL,
  inline_lunge_left TINYINT NULL,
  shoulder_mobility_right TINYINT NULL,
  shoulder_mobility_left TINYINT NULL,
  active_slr_right TINYINT NULL,
  active_slr_left TINYINT NULL,
  trunk_stability_push_up TINYINT NULL,
  rotary_stability_right TINYINT NULL,
  rotary_stability_left TINYINT NULL,
  shoulder_clearing_right_pain BOOLEAN NULL,
  shoulder_clearing_left_pain BOOLEAN NULL,
  extension_clearing_pain BOOLEAN NULL,
  flexion_clearing_pain BOOLEAN NULL,
  notes TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT athlete_fms_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS athlete_imu (
  athlete_id VARCHAR(120) PRIMARY KEY,
  jump_height_cm DECIMAL(6,2) NULL,
  gct_ms DECIMAL(7,2) NULL,
  rsi DECIMAL(5,2) NULL,
  gait_symmetry_left DECIMAL(5,2) NULL,
  peak_velocity_ms DECIMAL(6,2) NULL,
  notes TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT athlete_imu_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS athlete_recovery (
  athlete_id VARCHAR(120) PRIMARY KEY,
  hrv_ms DECIMAL(6,2) NULL,
  hrv_baseline_ms DECIMAL(6,2) NULL,
  resting_heart_rate INT NULL,
  sleep_score DECIMAL(5,2) NULL,
  fatigue_index DECIMAL(5,2) NULL,
  acwr DECIMAL(5,2) NULL,
  rehab_stage VARCHAR(120) NULL,
  clearance_pct DECIMAL(5,2) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT athlete_recovery_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS athlete_history (
  id VARCHAR(120) PRIMARY KEY,
  athlete_id VARCHAR(120) NOT NULL,
  session_order INT NOT NULL DEFAULT 0,
  session_title VARCHAR(200) NOT NULL DEFAULT '',
  assessment_date VARCHAR(50) NOT NULL DEFAULT '',
  height_cm DECIMAL(6,2) NULL,
  weight_kg DECIMAL(6,2) NOT NULL DEFAULT 0,
  waist_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  hip_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  push_ups INT NOT NULL DEFAULT 0,
  curls_up INT NOT NULL DEFAULT 0,
  plank_seconds INT NULL,
  three_rm_weight DECIMAL(7,2) NOT NULL DEFAULT 0,
  three_rm_reps INT NOT NULL DEFAULT 3,
  three_rm_exercise VARCHAR(200) NULL,
  cindy_rounds INT NULL,
  cindy_extra_reps INT NULL,
  ymca_recovery_hr INT NULL,
  limb_length_right_cm DECIMAL(6,2) NULL,
  limb_length_left_cm DECIMAL(6,2) NULL,
  anterior_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  anterior_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posteromedial_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posteromedial_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posterolateral_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posterolateral_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  ignore_body_composition BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_push_ups BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_curls_up BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_strength BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_cindy BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_y_balance BOOLEAN NOT NULL DEFAULT FALSE,
  ignore_imu BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT athlete_history_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE CASCADE,
  INDEX athlete_history_athlete_idx (athlete_id),
  INDEX athlete_history_date_idx (assessment_date),
  INDEX athlete_history_order_idx (athlete_id, session_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS athlete_history_fms (
  history_id VARCHAR(120) PRIMARY KEY,
  deep_squat TINYINT NULL,
  hurdle_step_right TINYINT NULL,
  hurdle_step_left TINYINT NULL,
  inline_lunge_right TINYINT NULL,
  inline_lunge_left TINYINT NULL,
  shoulder_mobility_right TINYINT NULL,
  shoulder_mobility_left TINYINT NULL,
  active_slr_right TINYINT NULL,
  active_slr_left TINYINT NULL,
  trunk_stability_push_up TINYINT NULL,
  rotary_stability_right TINYINT NULL,
  rotary_stability_left TINYINT NULL,
  shoulder_clearing_right_pain BOOLEAN NULL,
  shoulder_clearing_left_pain BOOLEAN NULL,
  extension_clearing_pain BOOLEAN NULL,
  flexion_clearing_pain BOOLEAN NULL,
  notes TEXT NULL,
  CONSTRAINT athlete_history_fms_fk FOREIGN KEY (history_id) REFERENCES athlete_history(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS athlete_history_imu (
  history_id VARCHAR(120) PRIMARY KEY,
  jump_height_cm DECIMAL(6,2) NULL,
  gct_ms DECIMAL(7,2) NULL,
  rsi DECIMAL(5,2) NULL,
  gait_symmetry_left DECIMAL(5,2) NULL,
  peak_velocity_ms DECIMAL(6,2) NULL,
  notes TEXT NULL,
  CONSTRAINT athlete_history_imu_fk FOREIGN KEY (history_id) REFERENCES athlete_history(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS athlete_history_recovery (
  history_id VARCHAR(120) PRIMARY KEY,
  hrv_ms DECIMAL(6,2) NULL,
  hrv_baseline_ms DECIMAL(6,2) NULL,
  resting_heart_rate INT NULL,
  sleep_score DECIMAL(5,2) NULL,
  fatigue_index DECIMAL(5,2) NULL,
  acwr DECIMAL(5,2) NULL,
  rehab_stage VARCHAR(120) NULL,
  clearance_pct DECIMAL(5,2) NULL,
  CONSTRAINT athlete_history_recovery_fk FOREIGN KEY (history_id) REFERENCES athlete_history(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assessments (
  id VARCHAR(120) PRIMARY KEY,
  athlete_id VARCHAR(120) NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'health_screening',
  tracking_code VARCHAR(32) NULL UNIQUE,
  status ENUM('PENDING', 'APPROVED', 'REFERRAL_NEEDED', 'CONDITIONAL') NOT NULL DEFAULT 'PENDING',
  risk_level ENUM('GREEN', 'YELLOW', 'RED') NOT NULL DEFAULT 'GREEN',
  bmi DECIMAL(5,2) NULL,
  bmi_category VARCHAR(100) NULL,
  full_name VARCHAR(200) NOT NULL DEFAULT '',
  gender VARCHAR(20) NOT NULL DEFAULT '',
  phone VARCHAR(50) NOT NULL DEFAULT '',
  birth_date VARCHAR(50) NOT NULL DEFAULT '',
  age DECIMAL(5,2) NULL,
  height_cm DECIMAL(6,2) NULL,
  weight_kg DECIMAL(6,2) NULL,
  doctor_name VARCHAR(200) NOT NULL DEFAULT '',
  doctor_phone VARCHAR(50) NOT NULL DEFAULT '',
  physiotherapist_name VARCHAR(200) NOT NULL DEFAULT '',
  occupation VARCHAR(200) NOT NULL DEFAULT '',
  special_shoes VARCHAR(200) NOT NULL DEFAULT '',
  prolonged_sitting BOOLEAN NOT NULL DEFAULT FALSE,
  repetitive_movement BOOLEAN NOT NULL DEFAULT FALSE,
  repetitive_movement_desc TEXT NULL,
  stress_level INT NULL,
  recreation VARCHAR(255) NOT NULL DEFAULT '',
  injury_type VARCHAR(255) NOT NULL DEFAULT '',
  injury_occurrence_time VARCHAR(120) NOT NULL DEFAULT '',
  injury_has_symptoms BOOLEAN NOT NULL DEFAULT FALSE,
  had_surgery BOOLEAN NOT NULL DEFAULT FALSE,
  surgery_type VARCHAR(255) NOT NULL DEFAULT '',
  surgery_date VARCHAR(80) NOT NULL DEFAULT '',
  risk_title VARCHAR(255) NOT NULL DEFAULT '',
  risk_recommendation TEXT NULL,
  positive_parq_count INT NOT NULL DEFAULT 0,
  signature LONGTEXT NULL,
  trainer_name VARCHAR(200) NULL,
  trainer_notes TEXT NULL,
  trainer_decision VARCHAR(500) NULL,
  created_by CHAR(36) NULL,
  reviewed_by CHAR(36) NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT assessments_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE SET NULL,
  CONSTRAINT assessments_created_by_fk FOREIGN KEY (created_by) REFERENCES coaches(id) ON DELETE SET NULL,
  CONSTRAINT assessments_reviewed_by_fk FOREIGN KEY (reviewed_by) REFERENCES coaches(id) ON DELETE SET NULL,
  INDEX assessments_athlete_idx (athlete_id),
  INDEX assessments_created_by_idx (created_by),
  INDEX assessments_reviewed_by_idx (reviewed_by),
  INDEX assessments_risk_level_idx (risk_level),
  INDEX assessments_status_idx (status),
  INDEX assessments_category_idx (category),
  INDEX assessments_created_at_idx (created_at),
  INDEX assessments_full_name_idx (full_name),
  INDEX assessments_phone_idx (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assessment_parq_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id VARCHAR(120) NOT NULL,
  question_key VARCHAR(100) NOT NULL,
  answer_bool BOOLEAN NULL,
  answer_text TEXT NULL,
  CONSTRAINT assessment_parq_fk FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
  UNIQUE KEY assessment_parq_unique (assessment_id, question_key),
  INDEX assessment_parq_parent_idx (assessment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assessment_medications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id VARCHAR(120) NOT NULL,
  name VARCHAR(200) NOT NULL,
  dosage VARCHAR(120) NOT NULL DEFAULT '',
  reason VARCHAR(255) NOT NULL DEFAULT '',
  CONSTRAINT assessment_meds_fk FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
  INDEX assessment_meds_parent_idx (assessment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assessment_list_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id VARCHAR(120) NOT NULL,
  list_type ENUM('hobby', 'affected_area', 'chronic_condition') NOT NULL,
  item_value VARCHAR(255) NOT NULL,
  CONSTRAINT assessment_list_fk FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
  INDEX assessment_list_parent_idx (assessment_id, list_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assessment_risk_flags (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id VARCHAR(120) NOT NULL,
  flag_kind ENUM('flag', 'warning') NOT NULL,
  source VARCHAR(120) NOT NULL,
  level ENUM('HIGH', 'MODERATE', 'LOW') NOT NULL,
  message TEXT NOT NULL,
  CONSTRAINT assessment_flags_fk FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
  INDEX assessment_flags_parent_idx (assessment_id, flag_kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS y_balance_assessments (
  id VARCHAR(120) PRIMARY KEY,
  athlete_id VARCHAR(120) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'biomechanics',
  assessment_date VARCHAR(50) NOT NULL DEFAULT '',
  limb_length_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  limb_length_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  anterior_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  anterior_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posteromedial_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posteromedial_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posterolateral_right_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  posterolateral_left_cm DECIMAL(6,2) NOT NULL DEFAULT 0,
  composite_right_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  composite_left_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  anterior_asymmetry_cm DECIMAL(5,2) NOT NULL DEFAULT 0,
  posteromedial_asymmetry_cm DECIMAL(5,2) NOT NULL DEFAULT 0,
  posterolateral_asymmetry_cm DECIMAL(5,2) NOT NULL DEFAULT 0,
  risk_level ENUM('GREEN', 'YELLOW', 'RED') NOT NULL DEFAULT 'GREEN',
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT y_balance_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE CASCADE,
  CONSTRAINT y_balance_created_by_fk FOREIGN KEY (created_by) REFERENCES coaches(id) ON DELETE SET NULL,
  INDEX y_balance_athlete_idx (athlete_id),
  INDEX y_balance_date_idx (assessment_date),
  INDEX y_balance_created_by_idx (created_by),
  INDEX y_balance_created_at_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS y_balance_flags (
  id INT AUTO_INCREMENT PRIMARY KEY,
  y_balance_id VARCHAR(120) NOT NULL,
  source VARCHAR(120) NOT NULL DEFAULT 'y_balance',
  level ENUM('HIGH', 'MODERATE', 'LOW') NOT NULL DEFAULT 'LOW',
  message TEXT NOT NULL,
  CONSTRAINT y_balance_flags_fk FOREIGN KEY (y_balance_id) REFERENCES y_balance_assessments(id) ON DELETE CASCADE,
  INDEX y_balance_flags_parent_idx (y_balance_id)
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

CREATE TABLE IF NOT EXISTS athlete_posture (
  athlete_id VARCHAR(120) PRIMARY KEY,
  data JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT athlete_posture_athlete_fk FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
