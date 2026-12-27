export type RehabSide = 'left' | 'right' | 'bilateral';
export type RehabSeverityGrade = 'grade_1' | 'grade_2' | 'grade_3' | 'post_op';
export type RehabMechanism = 'contact' | 'non_contact' | 'overuse';
export type RehabStatus = 'active' | 'rts_cleared' | 'closed';
export type SwellingLevel = 'none' | 'mild' | 'moderate' | 'severe';

export interface RehabLog {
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

export interface RehabCase {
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
  latestLog?: RehabLog | null;
}

export interface RehabCaseWithLogs extends RehabCase {
  logs: RehabLog[];
}

export interface CreateRehabCasePayload {
  athleteName: string;
  athleteAge?: number | null;
  athleteGender?: 'male' | 'female' | null;
  bodyRegion: string;
  injuredStructure?: string | null;
  side: RehabSide;
  severityGrade: RehabSeverityGrade;
  mechanism: RehabMechanism;
  injuryDateJalali: string;
  currentPhase: number;
  status?: RehabStatus;
  redFlags?: string[];
  notes?: string | null;
}

export type UpdateRehabCasePayload = Partial<CreateRehabCasePayload>;

export interface CreateRehabLogPayload {
  logDateJalali: string;
  painRest: number;
  painActivity: number;
  swellingLevel: SwellingLevel;
  romAffected?: number | null;
  romHealthy?: number | null;
  lsiPercent?: number | null;
  psychReadiness?: number | null;
  phaseAtLog: number;
  coachNote?: string | null;
}

export const REHAB_PHASE_LABELS: Record<number, { title: string; short: string }> = {
  1: { title: 'فاز ۱: حاد و محافظتی', short: 'فاز ۱ (حاد و محافظتی)' },
  2: { title: 'فاز ۲: قدرت و کنترل', short: 'فاز ۲ (قدرت و کنترل)' },
  3: { title: 'فاز ۳: توان و چابکی', short: 'فاز ۳ (توان و چابکی)' },
  4: { title: 'فاز ۴: بازگشت به ورزش (RTS)', short: 'فاز ۴ (RTS)' },
};

export const REHAB_SIDE_LABELS: Record<RehabSide, string> = {
  right: 'راست',
  left: 'چپ',
  bilateral: 'دوطرفه',
};

export const REHAB_SEVERITY_LABELS: Record<RehabSeverityGrade, string> = {
  grade_1: 'درجه ۱ (خفیف)',
  grade_2: 'درجه ۲ (متوسط)',
  grade_3: 'درجه ۳ (شدید / پارگی کامل)',
  post_op: 'پس از جراحی (Post-Op)',
};

export const REHAB_MECHANISM_LABELS: Record<RehabMechanism, string> = {
  non_contact: 'غیربرخوردی',
  contact: 'برخوردی',
  overuse: 'استفاده بیش‌ازحد (Overuse)',
};

export const REHAB_STATUS_LABELS: Record<RehabStatus, string> = {
  active: 'فعال (در حال بازتوانی)',
  rts_cleared: 'آماده بازگشت به ورزش (RTS)',
  closed: 'بسته‌شده',
};

export const SWELLING_LEVEL_LABELS: Record<SwellingLevel, string> = {
  none: 'بدون تورم',
  mild: 'خفیف',
  moderate: 'متوسط',
  severe: 'شدید',
};

export const COMMON_BODY_REGIONS = [
  'زانو',
  'مچ پا',
  'شانه',
  'همسترینگ',
  'کمر',
  'کشاله ران',
  'آرنج / مچ دست',
  'لگن',
];

export const CLINICAL_RED_FLAGS = [
  'بی‌ثباتی یا قفل‌شدگی مفصل',
  'درد شبانه شدید',
  'بی‌حسی یا گزگز',
  'تب یا قرمزی موضعی',
];
