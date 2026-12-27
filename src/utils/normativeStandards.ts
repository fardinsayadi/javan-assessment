import { AthleteData, CalculatedMetrics, Gender } from '../types/fitness';
import { calculateFms, FmsResult } from './fms';

export type TrafficLightStatus = 'green' | 'yellow' | 'red';
export type NormativeTier = 'unmeasured' | 'poor' | 'average' | 'good' | 'excellent' | 'elite';
export type AcsmAgeGroup = '20-29' | '30-39' | '40-49' | '50-59' | '60+';
export type StrengthExerciseType = 'bench' | 'squat' | 'deadlift';

export interface ScreeningFlag {
  level: 'red' | 'yellow';
  source: 'FMS' | 'Y-Balance';
  citation: string;
  message: string;
}

export interface ScreeningRiskSummary {
  status: TrafficLightStatus;
  labelFa: string;
  citation: string;
  fms: FmsResult;
  fmsStatus: TrafficLightStatus;
  yBalanceHasData: boolean;
  yBalanceStatus: TrafficLightStatus;
  yBalanceCompositeAvg: number;
  yBalanceAnteriorAsymCm: number;
  flags: ScreeningFlag[];
}

export interface PerformanceFactorStandard {
  key: 'bodyComposition' | 'strength' | 'endurance' | 'metabolic';
  labelFa: string;
  citation: string;
  rawValueDisplay: string;
  secondaryDisplay: string;
  tier: NormativeTier;
  tierLabelFa: string;
  percentileBand: string;
  zScoreEstimate: number | null;
  /** Ordinal rank (1 = weakest, 5 = highest) used only to prioritize training focus, never summed into a 0-100 score. */
  normativeRank: number;
  isMeasured: boolean;
}

export interface ThreeLayerClinicalReport {
  ageGroup: AcsmAgeGroup;
  screening: ScreeningRiskSummary;
  performanceProfile: PerformanceFactorStandard[];
}

// ============================================================================
// Safe Numeric Helpers
// ============================================================================

function safeNum(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Maps chronological age to standard ACSM age brackets.
 * Note: For athletes under 20 years old, the '20-29' bracket is used as a temporary approximation
 * until dedicated youth/adolescent normative tables are introduced.
 */
export function resolveAcsmAgeGroup(age: unknown): AcsmAgeGroup {
  const a = safeNum(age, 25);
  if (a < 30) return '20-29'; // includes < 20 as temporary approximation
  if (a < 40) return '30-39';
  if (a < 50) return '40-49';
  if (a < 60) return '50-59';
  return '60+';
}

/**
 * Helper for 5-level ascending ACSM cutoffs: [fairMin, goodMin, veryGoodMin, excellentMin]
 * < fairMin => ضعیف | fairMin..goodMin-1 => متوسط | goodMin..veryGoodMin-1 => خوب | veryGoodMin..excellentMin-1 => بسیار خوب | >= excellentMin => عالی
 */
function classifyFiveLevelAscending(
  value: number,
  cutoffs: readonly [number, number, number, number]
): {
  tier: Exclude<NormativeTier, 'unmeasured'>;
  labelFa: string;
  percentileBand: string;
  zScoreEstimate: number;
  rank: number;
} {
  const [fairMin, goodMin, veryGoodMin, excellentMin] = cutoffs;
  if (value >= excellentMin) {
    return { tier: 'elite', labelFa: 'عالی', percentileBand: 'P90+', zScoreEstimate: 1.4, rank: 5 };
  }
  if (value >= veryGoodMin) {
    return { tier: 'excellent', labelFa: 'بسیار خوب', percentileBand: 'P75–P90', zScoreEstimate: 0.8, rank: 4 };
  }
  if (value >= goodMin) {
    return { tier: 'good', labelFa: 'خوب', percentileBand: 'P50–P75', zScoreEstimate: 0.2, rank: 3 };
  }
  if (value >= fairMin) {
    return { tier: 'average', labelFa: 'متوسط', percentileBand: 'P25–P50', zScoreEstimate: -0.4, rank: 2 };
  }
  return { tier: 'poor', labelFa: 'ضعیف', percentileBand: '< P25', zScoreEstimate: -1.2, rank: 1 };
}

// ============================================================================
// 1. ACSM Age/Sex Normative Tables
// ============================================================================

// ACSM Push-ups (reps) cutoffs: [Fair, Good, Very Good, Excellent]
export const ACSM_PUSHUP_NORMS: Record<Gender, Record<AcsmAgeGroup, readonly [number, number, number, number]>> = {
  male: {
    '20-29': [17, 22, 29, 36],
    '30-39': [12, 17, 22, 30],
    '40-49': [10, 13, 17, 25],
    '50-59': [7, 10, 13, 21],
    '60+': [5, 8, 11, 18],
  },
  female: {
    '20-29': [10, 15, 21, 30],
    '30-39': [8, 13, 20, 27],
    '40-49': [5, 11, 15, 24],
    '50-59': [2, 7, 11, 21],
    '60+': [2, 5, 12, 17],
  },
};

// ACSM Curl-ups / Core Endurance (reps) cutoffs: [Fair, Good, Very Good, Excellent]
export const ACSM_CURLUP_NORMS: Record<Gender, Record<AcsmAgeGroup, readonly [number, number, number, number]>> = {
  male: {
    '20-29': [29, 35, 42, 50],
    '30-39': [24, 30, 36, 45],
    '40-49': [19, 25, 31, 40],
    '50-59': [14, 20, 26, 35],
    '60+': [10, 15, 21, 30],
  },
  female: {
    '20-29': [24, 30, 36, 44],
    '30-39': [19, 25, 31, 39],
    '40-49': [14, 20, 26, 34],
    '50-59': [10, 15, 21, 29],
    '60+': [7, 12, 17, 24],
  },
};

// CrossFit Cindy Benchmark (AMRAP 20 min: 30 reps/round) performance cutoffs (total reps):
// [Intermediate(متوسط), Good(خوب), Pro/RX(حرفه‌ای / RX)] — below Intermediate => مبتدی
export const CINDY_PERFORMANCE_NORMS: Record<Gender, readonly [number, number, number]> = {
  male: [300, 450, 600], // 10, 15, 20 rounds
  female: [240, 390, 510], // 8, 13, 17 rounds
};

export function classifyCindyPerformance(
  totalReps: number,
  gender: Gender
): {
  tier: Exclude<NormativeTier, 'unmeasured'>;
  labelFa: string;
  percentileBand: string;
  zScoreEstimate: number;
  rank: number;
} {
  const reps = Math.max(0, safeNum(totalReps, 0));
  const [interMin, goodMin, rxMin] = CINDY_PERFORMANCE_NORMS[gender];
  if (reps >= rxMin) {
    return { tier: 'elite', labelFa: 'حرفه‌ای / RX', percentileBand: 'P90+', zScoreEstimate: 1.5, rank: 5 };
  }
  if (reps >= goodMin) {
    return { tier: 'good', labelFa: 'خوب', percentileBand: 'P65–P90', zScoreEstimate: 0.6, rank: 3 };
  }
  if (reps >= interMin) {
    return { tier: 'average', labelFa: 'متوسط', percentileBand: 'P35–P65', zScoreEstimate: 0.0, rank: 2 };
  }
  return { tier: 'poor', labelFa: 'مبتدی', percentileBand: '< P35', zScoreEstimate: -1.0, rank: 1 };
}

// Relative 1RM (1RM / Body Weight) base standards (Age 20-29) by Exercise & Sex (NSCA / ExRx):
// [Novice(نوسا), Intermediate(متوسط), Advanced(پیشرفته), Elite(نخبه)] — below Novice => مبتدی
export const RELATIVE_STRENGTH_BASE_NORMS: Record<
  StrengthExerciseType,
  Record<Gender, readonly [number, number, number, number]>
> = {
  bench: {
    male: [0.65, 0.90, 1.20, 1.50],
    female: [0.40, 0.55, 0.75, 1.00],
  },
  squat: {
    male: [0.85, 1.20, 1.55, 2.00],
    female: [0.60, 0.85, 1.15, 1.50],
  },
  deadlift: {
    male: [1.00, 1.40, 1.80, 2.30],
    female: [0.70, 1.00, 1.35, 1.75],
  },
};

// Age-adjustment factors for Relative 1RM standards (NSCA / ExRx Masters progression)
export const STRENGTH_AGE_FACTORS: Record<AcsmAgeGroup, number> = {
  '20-29': 1.0,
  '30-39': 0.96,
  '40-49': 0.90,
  '50-59': 0.82,
  '60+': 0.72,
};

export function getRelativeStrengthCutoffs(
  exercise: StrengthExerciseType,
  gender: Gender,
  ageGroup: AcsmAgeGroup
): readonly [number, number, number, number] {
  const base = RELATIVE_STRENGTH_BASE_NORMS[exercise][gender];
  const factor = STRENGTH_AGE_FACTORS[ageGroup];
  return [
    Number((base[0] * factor).toFixed(2)),
    Number((base[1] * factor).toFixed(2)),
    Number((base[2] * factor).toFixed(2)),
    Number((base[3] * factor).toFixed(2)),
  ] as const;
}

export function classifyPushUpsAcsm(reps: number, gender: Gender, age: number) {
  const ageGroup = resolveAcsmAgeGroup(age);
  return { ageGroup, ...classifyFiveLevelAscending(Math.max(0, safeNum(reps, 0)), ACSM_PUSHUP_NORMS[gender][ageGroup]) };
}

export function classifyCurlUpsAcsm(reps: number, gender: Gender, age: number) {
  const ageGroup = resolveAcsmAgeGroup(age);
  return { ageGroup, ...classifyFiveLevelAscending(Math.max(0, safeNum(reps, 0)), ACSM_CURLUP_NORMS[gender][ageGroup]) };
}

export function detectStrengthExerciseType(exerciseName?: string): {
  type: StrengthExerciseType;
  labelFa: string;
} {
  const text = String(exerciseName || '').toLowerCase();
  if (text.includes('پرس') || text.includes('سینه') || text.includes('bench')) {
    return { type: 'bench', labelFa: 'پرس سینه' };
  }
  if (text.includes('ددلیفت') || text.includes('لیفت') || text.includes('deadlift')) {
    return { type: 'deadlift', labelFa: 'ددلیفت' };
  }
  return { type: 'squat', labelFa: 'اسکات' };
}

export function classifyRelativeStrength(
  ratio: number,
  gender: Gender,
  exerciseName?: string,
  age?: number
): {
  exerciseLabelFa: string;
  ageGroup: AcsmAgeGroup;
  tier: Exclude<NormativeTier, 'unmeasured'>;
  labelFa: string;
  percentileBand: string;
  zScoreEstimate: number;
  rank: number;
} {
  const { type, labelFa: exerciseLabelFa } = detectStrengthExerciseType(exerciseName);
  const ageGroup = resolveAcsmAgeGroup(age ?? 25);
  const [noviceMin, interMin, advMin, eliteMin] = getRelativeStrengthCutoffs(type, gender, ageGroup);
  const r = safeNum(ratio, 0);

  if (r >= eliteMin) {
    return { exerciseLabelFa, ageGroup, tier: 'elite', labelFa: 'نخبه', percentileBand: 'P95+', zScoreEstimate: 1.8, rank: 5 };
  }
  if (r >= advMin) {
    return { exerciseLabelFa, ageGroup, tier: 'excellent', labelFa: 'پیشرفته', percentileBand: 'P80–P95', zScoreEstimate: 1.0, rank: 4 };
  }
  if (r >= interMin) {
    return { exerciseLabelFa, ageGroup, tier: 'good', labelFa: 'متوسط', percentileBand: 'P50–P80', zScoreEstimate: 0.3, rank: 3 };
  }
  if (r >= noviceMin) {
    return { exerciseLabelFa, ageGroup, tier: 'average', labelFa: 'نوسا', percentileBand: 'P25–P50', zScoreEstimate: -0.4, rank: 2 };
  }
  return { exerciseLabelFa, ageGroup, tier: 'poor', labelFa: 'مبتدی', percentileBand: '< P25', zScoreEstimate: -1.1, rank: 1 };
}

export function classifyBodyCompositionWho(bmi: number, whr: number, gender: Gender): {
  bmiLabelFa: string;
  whrRiskLabelFa: string;
  whrIsHighRisk: boolean;
  tier: Exclude<NormativeTier, 'unmeasured'>;
  tierLabelFa: string;
  percentileBand: string;
  zScoreEstimate: number;
  rank: number;
} {
  const safeBmi = safeNum(bmi, 0);
  const safeWhr = safeNum(whr, 0);
  const whrCutoff = gender === 'female' ? 0.85 : 0.90;
  const whrIsHighRisk = safeWhr > 0 && safeWhr > whrCutoff;
  const whrRiskLabelFa = safeWhr > 0 ? (whrIsHighRisk ? 'WHR پرخطر' : 'WHR کم‌خطر') : 'WHR ثبت نشده';

  if (safeBmi < 18.5) {
    return {
      bmiLabelFa: 'کم‌وزن',
      whrRiskLabelFa,
      whrIsHighRisk,
      tier: 'average',
      tierLabelFa: 'کم‌وزن',
      percentileBand: '< P15',
      zScoreEstimate: -1.0,
      rank: 2,
    };
  }
  if (safeBmi < 25) {
    return {
      bmiLabelFa: 'نرمال',
      whrRiskLabelFa,
      whrIsHighRisk,
      tier: whrIsHighRisk ? 'good' : 'elite',
      tierLabelFa: whrIsHighRisk ? 'نرمال (WHR پرخطر)' : 'نرمال (مطلوب)',
      percentileBand: whrIsHighRisk ? 'P50–P75' : 'P75–P90',
      zScoreEstimate: whrIsHighRisk ? 0.2 : 1.0,
      rank: whrIsHighRisk ? 3 : 5,
    };
  }
  if (safeBmi < 30) {
    return {
      bmiLabelFa: 'اضافه‌وزن',
      whrRiskLabelFa,
      whrIsHighRisk,
      tier: whrIsHighRisk ? 'poor' : 'average',
      tierLabelFa: 'اضافه‌وزن',
      percentileBand: 'P25–P50',
      zScoreEstimate: -0.5,
      rank: whrIsHighRisk ? 1 : 2,
    };
  }
  return {
    bmiLabelFa: 'چاقی',
    whrRiskLabelFa,
    whrIsHighRisk,
    tier: 'poor',
    tierLabelFa: 'چاقی (پرخطر)',
    percentileBand: '< P15',
    zScoreEstimate: -1.4,
    rank: 1,
  };
}

// ============================================================================
// 2. Layer 1: Clinical Injury-Risk Screening (Traffic Light — FMS & Y-Balance ONLY)
// ============================================================================

export function evaluateScreeningRisk(athlete: AthleteData, metrics: CalculatedMetrics): ScreeningRiskSummary {
  const fms = calculateFms(athlete.fms || {});
  const yBalanceHasData =
    safeNum(athlete.limbLengthRight) > 0 &&
    safeNum(athlete.limbLengthLeft) > 0 &&
    (safeNum(athlete.anteriorRight) > 0 || safeNum(athlete.anteriorLeft) > 0);

  const flags: ScreeningFlag[] = [];
  let fmsStatus: TrafficLightStatus = 'green';
  let yBalanceStatus: TrafficLightStatus = 'green';

  // --- FMS Rules (Cook et al.) ---
  // Red: any score 0 (pain), any score 1, or any asymmetry
  // Yellow: total <= 14 (without 0/1/asymmetry)
  // Green: otherwise
  if (fms.hasPain) {
    fmsStatus = 'red';
    flags.push({
      level: 'red',
      source: 'FMS',
      citation: 'Cook et al.',
      message: 'ثبت نمره ۰ یا درد در غربالگری FMS — نیازمند ارجاع پزشکی / فیزیوتراپی.',
    });
  }
  if (fms.limitedPatternCount > 0) {
    fmsStatus = 'red';
    flags.push({
      level: 'red',
      source: 'FMS',
      citation: 'Cook et al.',
      message: `ثبت ${fms.limitedPatternCount} الگوی حرکتی با نمره ۱ در FMS (اولویت اصلاحی بالا).`,
    });
  }
  if (fms.asymmetryCount > 0) {
    fmsStatus = 'red';
    flags.push({
      level: 'red',
      source: 'FMS',
      citation: 'Cook et al.',
      message: `عدم تقارن راست/چپ در ${fms.asymmetryCount} الگوی FMS (ریسک آسیب افزایش‌یافته).`,
    });
  }
  if (fmsStatus === 'green' && fms.complete && fms.total !== null && fms.total <= 14) {
    fmsStatus = 'yellow';
    flags.push({
      level: 'yellow',
      source: 'FMS',
      citation: 'Cook et al.',
      message: `نمره کل FMS برابر ${fms.total}/21 (≤ ۱۴؛ نیازمند توجه و تمرین اصلاحی).`,
    });
  }

  // --- Y-Balance Rules (Plisky et al.) ---
  // Red: Anterior Asymmetry > 4 cm OR Composite Score < 89%
  // Yellow: Composite Score between 89% and 94%
  // Green: otherwise
  const antAsym = safeNum(metrics.anteriorAsymmetry, 0);
  const compAvg = safeNum(metrics.yBalanceAverageComposite, 0);

  if (yBalanceHasData) {
    if (antAsym > 4) {
      yBalanceStatus = 'red';
      flags.push({
        level: 'red',
        source: 'Y-Balance',
        citation: 'Plisky et al.',
        message: `اختلاف جهت قدامی Y-Balance برابر ${antAsym} cm (بیش از آستانه ۴ سانتی‌متر).`,
      });
    }
    if (compAvg > 0 && compAvg < 89) {
      yBalanceStatus = 'red';
      flags.push({
        level: 'red',
        source: 'Y-Balance',
        citation: 'Plisky et al.',
        message: `امتیاز ترکیبی Y-Balance برابر ${compAvg}% (کمتر از آستانه ۸۹٪).`,
      });
    } else if (yBalanceStatus === 'green' && compAvg >= 89 && compAvg <= 94) {
      yBalanceStatus = 'yellow';
      flags.push({
        level: 'yellow',
        source: 'Y-Balance',
        citation: 'Plisky et al.',
        message: `امتیاز ترکیبی Y-Balance برابر ${compAvg}% (محدوده احتیاط ۸۹٪ تا ۹۴٪).`,
      });
    }
  }

  const incompleteBoth = !fms.complete && !yBalanceHasData;
  let status: TrafficLightStatus = 'green';
  let labelFa = 'بدون هشدار (مطلوب)';

  if (fmsStatus === 'red' || yBalanceStatus === 'red') {
    status = 'red';
    labelFa = 'هشدار ریسک آسیب';
  } else if (fmsStatus === 'yellow' || yBalanceStatus === 'yellow' || incompleteBoth) {
    status = 'yellow';
    labelFa = incompleteBoth ? 'نیاز به تکمیل غربالگری' : 'نیاز به توجه';
  }

  return {
    status,
    labelFa,
    citation: 'مرجع: FMS (Cook) / Y-Balance (Plisky)',
    fms,
    fmsStatus,
    yBalanceHasData,
    yBalanceStatus,
    yBalanceCompositeAvg: compAvg,
    yBalanceAnteriorAsymCm: antAsym,
    flags,
  };
}

// ============================================================================
// 3. Layer 2: Functional Performance Profile (Age/Sex Stratified Norms)
// ============================================================================

export function evaluatePerformanceProfile(
  athlete: AthleteData,
  metrics: CalculatedMetrics
): PerformanceFactorStandard[] {
  const gender: Gender = athlete.gender === 'female' ? 'female' : 'male';
  const ageGroup = resolveAcsmAgeGroup(athlete.age);

  // 1. Body Composition (WHO / ACSM)
  const bodyMeasured = safeNum(athlete.height) > 0 && safeNum(athlete.weight) > 0 && safeNum(metrics.bmi) > 0;
  const bodyWho = bodyMeasured ? classifyBodyCompositionWho(metrics.bmi, metrics.whr, gender) : null;

  // 2. Maximal Strength (Exercise-, Sex- & Age-Specific Relative 1RM — NSCA / ExRx)
  const strengthMeasured = safeNum(athlete.threeRmWeight) > 0 && safeNum(metrics.estimatedOneRmAverage) > 0;
  const strengthStd = strengthMeasured
    ? classifyRelativeStrength(metrics.strengthToWeightRatio, gender, athlete.threeRmExercise, athlete.age)
    : null;

  // 3. Muscular Endurance (ACSM Push-ups + Curl-ups by Age & Sex)
  const pushUps = Math.max(0, safeNum(athlete.pushUps, 0));
  const curlsUp = Math.max(0, safeNum(athlete.curlsUp, 0));
  const enduranceMeasured = pushUps > 0 || curlsUp > 0;
  let enduranceTier: NormativeTier = 'unmeasured';
  let enduranceLabelFa = 'ثبت نشده';
  let endurancePercentile = '—';
  let enduranceZ: number | null = null;
  let enduranceRank = 99;
  let enduranceSub = 'تست ثبت نشده';

  if (enduranceMeasured) {
    const pushRes = pushUps > 0 ? classifyFiveLevelAscending(pushUps, ACSM_PUSHUP_NORMS[gender][ageGroup]) : null;
    const curlRes = curlsUp > 0 ? classifyFiveLevelAscending(curlsUp, ACSM_CURLUP_NORMS[gender][ageGroup]) : null;
    const active = [pushRes, curlRes].filter((x): x is NonNullable<typeof x> => x !== null);
    const avgRank = Math.round(active.reduce((sum, x) => sum + x.rank, 0) / active.length);
    const rankToTier: Record<number, { tier: Exclude<NormativeTier, 'unmeasured'>; label: string; pct: string; z: number }> = {
      1: { tier: 'poor', label: 'ضعیف', pct: '< P25', z: -1.2 },
      2: { tier: 'average', label: 'متوسط', pct: 'P25–P50', z: -0.4 },
      3: { tier: 'good', label: 'خوب', pct: 'P50–P75', z: 0.2 },
      4: { tier: 'excellent', label: 'بسیار خوب', pct: 'P75–P90', z: 0.8 },
      5: { tier: 'elite', label: 'عالی', pct: 'P90+', z: 1.4 },
    };
    const mapped = rankToTier[Math.max(1, Math.min(5, avgRank))];
    enduranceTier = mapped.tier;
    enduranceLabelFa = mapped.label;
    endurancePercentile = mapped.pct;
    enduranceZ = mapped.z;
    enduranceRank = avgRank;
    enduranceSub = [
      pushRes ? `شنا: ${pushRes.labelFa}` : null,
      curlRes ? `درازنشست: ${curlRes.labelFa}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
  }

  // 4. Metabolic Endurance (CrossFit Cindy 20-min AMRAP — Raw Reps & Performance Tier)
  const cindyReps = Math.max(0, safeNum(metrics.cindyTotalReps, 0));
  const metabolicMeasured = cindyReps > 0;
  const cindyNorm = metabolicMeasured ? classifyCindyPerformance(cindyReps, gender) : null;

  return [
    {
      key: 'bodyComposition',
      labelFa: 'ترکیب بدنی',
      citation: 'مرجع: WHO / ACSM',
      rawValueDisplay: bodyMeasured ? `BMI ${metrics.bmi} (${bodyWho!.bmiLabelFa})` : 'ثبت نشده',
      secondaryDisplay: bodyMeasured ? `WHR ${metrics.whr} · ${bodyWho!.whrRiskLabelFa}` : 'قد و وزن وارد نشده',
      tier: bodyWho ? bodyWho.tier : 'unmeasured',
      tierLabelFa: bodyWho ? bodyWho.tierLabelFa : 'ثبت نشده',
      percentileBand: bodyWho ? bodyWho.percentileBand : '—',
      zScoreEstimate: bodyWho ? bodyWho.zScoreEstimate : null,
      normativeRank: bodyWho ? bodyWho.rank : 99,
      isMeasured: bodyMeasured,
    },
    {
      key: 'strength',
      labelFa: 'قدرت بیشینه (1RM نسبی)',
      citation: `مرجع: NSCA / ExRx (${strengthStd ? `${strengthStd.exerciseLabelFa} · ${ageGroup}` : `اسکات · ${ageGroup}`})`,
      rawValueDisplay: strengthMeasured ? `${metrics.estimatedOneRmAverage} kg (${metrics.strengthToWeightRatio}x)` : 'ثبت نشده',
      secondaryDisplay: strengthMeasured
        ? `${athlete.threeRmWeight} kg × ${athlete.threeRmReps ?? 3} تکرار`
        : 'رکورد وزنه ثبت نشده',
      tier: strengthStd ? strengthStd.tier : 'unmeasured',
      tierLabelFa: strengthStd ? strengthStd.labelFa : 'ثبت نشده',
      percentileBand: strengthStd ? strengthStd.percentileBand : '—',
      zScoreEstimate: strengthStd ? strengthStd.zScoreEstimate : null,
      normativeRank: strengthStd ? strengthStd.rank : 99,
      isMeasured: strengthMeasured,
    },
    {
      key: 'endurance',
      labelFa: 'استقامت عضلانی',
      citation: `مرجع: ACSM (${ageGroup})`,
      rawValueDisplay: enduranceMeasured ? `${pushUps} شنا · ${curlsUp} درازنشست` : 'ثبت نشده',
      secondaryDisplay: enduranceSub,
      tier: enduranceTier,
      tierLabelFa: enduranceLabelFa,
      percentileBand: endurancePercentile,
      zScoreEstimate: enduranceZ,
      normativeRank: enduranceRank,
      isMeasured: enduranceMeasured,
    },
    {
      key: 'metabolic',
      labelFa: 'استقامت متابولیک (Cindy)',
      citation: 'مرجع: پروتکل Cindy (۲۰ دقیقه AMRAP)',
      rawValueDisplay: metabolicMeasured ? `${metrics.cindyRoundsDisplay} (${cindyReps} reps)` : 'ثبت نشده',
      secondaryDisplay: metabolicMeasured ? `سطح عملکردی: ${cindyNorm!.labelFa}` : 'پروتکل Cindy ثبت نشده',
      tier: cindyNorm ? cindyNorm.tier : 'unmeasured',
      tierLabelFa: cindyNorm ? cindyNorm.labelFa : 'ثبت نشده',
      percentileBand: cindyNorm ? cindyNorm.percentileBand : '—',
      zScoreEstimate: cindyNorm ? cindyNorm.zScoreEstimate : null,
      normativeRank: cindyNorm ? cindyNorm.rank : 99,
      isMeasured: metabolicMeasured,
    },
  ];
}

export function buildThreeLayerReport(
  athlete: AthleteData,
  metrics: CalculatedMetrics
): ThreeLayerClinicalReport {
  const ageGroup = resolveAcsmAgeGroup(athlete.age);
  const screening = evaluateScreeningRisk(athlete, metrics);
  const performanceProfile = evaluatePerformanceProfile(athlete, metrics);
  return { ageGroup, screening, performanceProfile };
}
