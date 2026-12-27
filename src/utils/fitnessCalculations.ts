import { AthleteData, CalculatedMetrics, FormulaExplanation } from '../types/fitness';
import {
  ACSM_CURLUP_NORMS,
  ACSM_PUSHUP_NORMS,
  classifyCurlUpsAcsm,
  classifyPushUpsAcsm,
  classifyRelativeStrength,
  resolveAcsmAgeGroup,
} from './normativeStandards';

/**
 * Calculates BMI (Body Mass Index)
 * Formula: Weight (kg) / (Height (m))^2
 */
export function calculateBmi(weight: number, heightCm: number): {
  bmi: number;
  category: CalculatedMetrics['bmiCategory'];
  categoryFa: string;
  categoryEn: string;
  score: number;
} {
  if (!heightCm || heightCm <= 0 || !weight || weight <= 0) {
    return { bmi: 0, category: 'normal', categoryFa: 'نامعتبر', categoryEn: 'Invalid', score: 0 };
  }
  const heightM = heightCm / 100;
  const bmi = Number((weight / (heightM * heightM)).toFixed(2));

  let category: CalculatedMetrics['bmiCategory'] = 'normal';
  let categoryFa = 'وزن طبیعی و ایده‌آل';
  let categoryEn = 'Normal Weight';
  let score = 90;

  if (bmi < 18.5) {
    category = 'underweight';
    categoryFa = 'کم‌وزن (نیاز به افزایش حجم عضلانی)';
    categoryEn = 'Underweight';
    score = Math.max(40, Math.round(50 + (bmi - 14) * 8));
  } else if (bmi < 25) {
    category = 'normal';
    // Peak score at 21.7 - 23.0
    const diff = Math.abs(bmi - 22.0);
    score = Math.round(100 - diff * 3.5);
    categoryFa = 'طبیعی و نرمال (مطلوب)';
    categoryEn = 'Normal';
  } else if (bmi < 30) {
    category = 'overweight';
    categoryFa = 'اضافه وزن خفیف تا متوسط';
    categoryEn = 'Overweight';
    score = Math.max(50, Math.round(85 - (bmi - 25) * 6));
  } else if (bmi < 35) {
    category = 'obese1';
    categoryFa = 'چاقی درجه ۱';
    categoryEn = 'Obese Class I';
    score = Math.max(35, Math.round(55 - (bmi - 30) * 4));
  } else if (bmi < 40) {
    category = 'obese2';
    categoryFa = 'چاقی درجه ۲';
    categoryEn = 'Obese Class II';
    score = Math.max(20, Math.round(35 - (bmi - 35) * 3));
  } else {
    category = 'obese3';
    categoryFa = 'چاقی مفرط (درجه ۳)';
    categoryEn = 'Obese Class III';
    score = 15;
  }

  return { bmi, category, categoryFa, categoryEn, score: Math.min(100, Math.max(0, score)) };
}

/**
 * Calculates Waist-to-Hip Ratio (WHR)
 * Formula: Waist (cm) / Hip (cm)
 */
export function calculateWhr(waistCm: number, hipCm: number, gender: 'male' | 'female'): {
  whr: number;
  category: CalculatedMetrics['whrCategory'];
  categoryFa: string;
  categoryEn: string;
  score: number;
} {
  if (!waistCm || waistCm <= 0 || !hipCm || hipCm <= 0) {
    return { whr: 0, category: 'low', categoryFa: 'نامعتبر', categoryEn: 'Invalid', score: 0 };
  }
  const whr = Number((waistCm / hipCm).toFixed(2));

  let category: CalculatedMetrics['whrCategory'] = 'low';
  let categoryFa = 'محدوده ایده‌آل و کم‌خطر';
  let categoryEn = 'Low Risk / Healthy';
  let score = 95;

  if (gender === 'male') {
    if (whr < 0.90) {
      category = 'low';
      categoryFa = 'کم‌خطر و توزیع چربی ایده‌آل (< 0.90)';
      categoryEn = 'Low Risk (< 0.90)';
      score = Math.round(100 - (whr - 0.78) * 50);
    } else if (whr >= 0.90 && whr <= 0.95) {
      category = 'moderate';
      categoryFa = 'ریسک متوسط (0.90 تا 0.95)';
      categoryEn = 'Moderate Risk (0.90 - 0.95)';
      score = Math.round(75 - (whr - 0.90) * 300);
    } else {
      category = 'high';
      categoryFa = 'پرخطر و تجمع چربی شکمی (> 0.95)';
      categoryEn = 'High Risk (> 0.95)';
      score = Math.max(20, Math.round(55 - (whr - 0.95) * 200));
    }
  } else {
    // Female
    if (whr < 0.80) {
      category = 'low';
      categoryFa = 'کم‌خطر و توزیع چربی ایده‌آل (< 0.80)';
      categoryEn = 'Low Risk (< 0.80)';
      score = Math.round(100 - (whr - 0.70) * 50);
    } else if (whr >= 0.80 && whr <= 0.85) {
      category = 'moderate';
      categoryFa = 'ریسک متوسط (0.80 تا 0.85)';
      categoryEn = 'Moderate Risk (0.80 - 0.85)';
      score = Math.round(75 - (whr - 0.80) * 300);
    } else {
      category = 'high';
      categoryFa = 'پرخطر و تجمع چربی شکمی (> 0.85)';
      categoryEn = 'High Risk (> 0.85)';
      score = Math.max(20, Math.round(55 - (whr - 0.85) * 200));
    }
  }

  return { whr, category, categoryFa, categoryEn, score: Math.min(100, Math.max(0, score)) };
}

/**
 * 1RM Estimation from 3RM
 * Formulas (Dynamic Reps R):
 * If R = 1: 1RM = Weight
 * Epley: 1RM = Weight * (1 + R / 30)
 * Brzycki: 1RM = Weight / (1.0278 - (0.0278 * R))
 * For 1 < R <= 15, Average(Epley, Brzycki) provides an accurate realistic 1RM.
 * For R > 15, Epley is used to prevent Brzycki divergence.
 */
export function calculateOneRm(
  weight: number,
  bodyWeight: number,
  reps = 3,
  gender: 'male' | 'female' = 'male',
  age = 25,
  exerciseName = ''
): {
  epley: number;
  brzycki: number;
  average: number;
  ratio: number;
  score: number;
  labelFa: string;
} {
  if (!weight || weight <= 0) {
    return { epley: 0, brzycki: 0, average: 0, ratio: 0, score: 0, labelFa: 'تست انجام نشده' };
  }
  const safeReps = Math.max(1, Math.min(30, Math.round(Number.isFinite(reps) && reps > 0 ? reps : 3)));
  let epley: number;
  let brzycki: number;
  let average: number;

  if (safeReps === 1) {
    epley = Number(weight.toFixed(1));
    brzycki = Number(weight.toFixed(1));
    average = Number(weight.toFixed(1));
  } else {
    epley = Number((weight * (1 + safeReps / 30)).toFixed(1));
    const brzyckiDenom = 1.0278 - 0.0278 * safeReps;
    brzycki = brzyckiDenom > 0.25 ? Number((weight / brzyckiDenom).toFixed(1)) : epley;
    average = safeReps <= 15 ? Number(((epley + brzycki) / 2).toFixed(1)) : epley;
  }
  const ratio = bodyWeight > 0 ? Number((average / bodyWeight).toFixed(2)) : 0;

  const strengthNorm = classifyRelativeStrength(ratio, gender, exerciseName, age);
  const rankScoreMap: Record<number, number> = { 1: 35, 2: 55, 3: 72, 4: 86, 5: 96 };
  const score = rankScoreMap[strengthNorm.rank] ?? 50;
  const labelFa = `${strengthNorm.labelFa} (${strengthNorm.exerciseLabelFa} · رده ${strengthNorm.ageGroup})`;

  return { epley, brzycki, average, ratio, score, labelFa };
}

/**
 * Push-up evaluation using age/sex-stratified ACSM normative tables (20-29 to 60+).
 */
export function scorePushUps(reps: number, gender: 'male' | 'female', age: number): {
  score: number;
  rating: CalculatedMetrics['pushUpRating'];
  labelFa: string;
} {
  const safeReps = Math.max(0, Number.isFinite(reps) ? reps : 0);
  const ageGroup = resolveAcsmAgeGroup(age);
  const [fairMin, goodMin, veryGoodMin, excellentMin] = ACSM_PUSHUP_NORMS[gender][ageGroup];
  const norm = classifyPushUpsAcsm(safeReps, gender, age);

  if (safeReps >= excellentMin) {
    return { score: Math.min(100, 90 + Math.round((safeReps - excellentMin) * 1.5)), rating: 'excellent', labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
  }
  if (safeReps >= veryGoodMin) {
    return { score: Math.round(80 + ((safeReps - veryGoodMin) / Math.max(1, excellentMin - veryGoodMin)) * 10), rating: 'excellent', labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
  }
  if (safeReps >= goodMin) {
    return { score: Math.round(68 + ((safeReps - goodMin) / Math.max(1, veryGoodMin - goodMin)) * 12), rating: 'good', labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
  }
  if (safeReps >= fairMin) {
    return { score: Math.round(50 + ((safeReps - fairMin) / Math.max(1, goodMin - fairMin)) * 18), rating: 'average', labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
  }
  return { score: Math.max(15, Math.round((safeReps / Math.max(1, fairMin)) * 48)), rating: 'poor', labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
}

/**
 * Curl-up / Core endurance evaluation using age/sex-stratified ACSM normative tables (20-29 to 60+).
 */
export function scoreCurlUps(reps: number, gender: 'male' | 'female', age: number): {
  score: number;
  labelFa: string;
} {
  const safeReps = Math.max(0, Number.isFinite(reps) ? reps : 0);
  const ageGroup = resolveAcsmAgeGroup(age);
  const [fairMin, goodMin, veryGoodMin, excellentMin] = ACSM_CURLUP_NORMS[gender][ageGroup];
  const norm = classifyCurlUpsAcsm(safeReps, gender, age);

  if (safeReps >= excellentMin) {
    return { score: Math.min(100, 90 + Math.round((safeReps - excellentMin) * 1.2)), labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
  }
  if (safeReps >= veryGoodMin) {
    return { score: Math.round(80 + ((safeReps - veryGoodMin) / Math.max(1, excellentMin - veryGoodMin)) * 10), labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
  }
  if (safeReps >= goodMin) {
    return { score: Math.round(68 + ((safeReps - goodMin) / Math.max(1, veryGoodMin - goodMin)) * 12), labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
  }
  if (safeReps >= fairMin) {
    return { score: Math.round(50 + ((safeReps - fairMin) / Math.max(1, goodMin - fairMin)) * 18), labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
  }
  return { score: Math.max(15, Math.round((safeReps / Math.max(1, fairMin)) * 48)), labelFa: `${norm.labelFa} (ACSM ${ageGroup})` };
}

/**
 * Plank Hold Test (Seconds)
 */
export function scorePlank(seconds: number): {
  score: number;
  labelFa: string;
} {
  let score = 50;
  let labelFa = 'متوسط';

  if (seconds >= 180) {
    score = 100;
    labelFa = 'الیت و پایداری فوق‌العاده عضلات مرکزی (۳+ دقیقه)';
  } else if (seconds >= 120) {
    score = Math.round(85 + ((seconds - 120) / 60) * 15);
    labelFa = 'بسیار عالی (۲ تا ۳ دقیقه)';
  } else if (seconds >= 75) {
    score = Math.round(70 + ((seconds - 75) / 45) * 15);
    labelFa = 'خوب و استاندارد (۷۵ تا ۱۲۰ ثانیه)';
  } else if (seconds >= 45) {
    score = Math.round(50 + ((seconds - 45) / 30) * 20);
    labelFa = 'متوسط (۴۵ تا ۷۵ ثانیه)';
  } else {
    score = Math.max(10, Math.round((seconds / 45) * 50));
    labelFa = 'نیاز به تقویت پایداری ستون فقرات و Core (< ۴۵ ثانیه)';
  }

  return { score, labelFa };
}

/**
 * CrossFit Cindy Benchmark (AMRAP 20 min: 5 Pull-ups, 10 Push-ups, 15 Air Squats = 30 reps/round)
 * Replaces YMCA Step Test for CrossFit Box environments.
 */
export function scoreCindy(rounds = 0, extraReps = 0, gender: 'male' | 'female' = 'male'): {
  totalReps: number;
  roundsDisplay: string;
  score: number;
  rating: CalculatedMetrics['ymcaRating'];
  labelFa: string;
  vo2Max: number;
} {
  const safeRounds = Math.max(0, Math.floor(rounds || 0));
  const safeExtra = Math.max(0, Math.min(29, Math.floor(extraReps || 0)));
  const totalReps = safeRounds * 30 + safeExtra;
  const roundsDisplay = safeExtra > 0 ? `${safeRounds} راند + ${safeExtra}` : `${safeRounds} راند`;

  if (totalReps <= 0) {
    return {
      totalReps: 0,
      roundsDisplay: 'ثبت نشده',
      score: 0,
      rating: 'average',
      labelFa: 'تست Cindy انجام نشده',
      vo2Max: 0,
    };
  }

  const equivalentRounds = totalReps / 30;
  // Approximate metabolic VO2max estimate from 20-min Cindy output
  const vo2Max = Number(Math.min(68, Math.max(24, 30 + equivalentRounds * 1.35)).toFixed(1));

  const t = gender === 'male'
    ? { elite: 24, excellent: 20, good: 15, avg: 11, fair: 7 }
    : { elite: 21, excellent: 17, good: 13, avg: 9, fair: 6 };

  let score = 50;
  let rating: CalculatedMetrics['ymcaRating'] = 'average';
  let labelFa = 'متوسط (سطح عمومی باکس)';

  if (equivalentRounds >= t.elite) {
    score = Math.min(100, Math.round(94 + (equivalentRounds - t.elite) * 1.5));
    rating = 'excellent';
    labelFa = 'نخبه / RX+ (ظرفیت متابولیک فوق‌العاده)';
  } else if (equivalentRounds >= t.excellent) {
    score = Math.round(84 + ((equivalentRounds - t.excellent) / (t.elite - t.excellent)) * 10);
    rating = 'good';
    labelFa = 'عالی / RX (استقامت متابولیک بالا)';
  } else if (equivalentRounds >= t.good) {
    score = Math.round(70 + ((equivalentRounds - t.good) / (t.excellent - t.good)) * 14);
    rating = 'above_average';
    labelFa = 'خوب (بالاتر از میانگین باشگاه)';
  } else if (equivalentRounds >= t.avg) {
    score = Math.round(55 + ((equivalentRounds - t.avg) / (t.good - t.avg)) * 15);
    rating = 'average';
    labelFa = 'متوسط و استاندارد';
  } else if (equivalentRounds >= t.fair) {
    score = Math.round(35 + ((equivalentRounds - t.fair) / (t.avg - t.fair)) * 20);
    rating = 'below_average';
    labelFa = 'پایه (نیازمند توسعه ظرفیت هوازی-عضلانی)';
  } else {
    score = Math.max(15, Math.round((equivalentRounds / t.fair) * 35));
    rating = 'poor';
    labelFa = 'مبتدی / نیازمند آماده‌سازی پایه';
  }

  return { totalReps, roundsDisplay, score, rating, labelFa, vo2Max };
}

/**
 * Gait Pro IMU Sensor Assessment (Jump Height, RSI, Ground Contact Time, Gait Symmetry)
 */
export function scoreImu(imu?: AthleteData['imu']): {
  score: number;
  hasData: boolean;
  symmetryDiff: number;
  hasAsymmetryRisk: boolean;
  labelFa: string;
} {
  if (!imu) {
    return { score: 0, hasData: false, symmetryDiff: 0, hasAsymmetryRisk: false, labelFa: 'داده سنسور ثبت نشده' };
  }
  const jump = Number(imu.jumpHeightCm || 0);
  const rsi = Number(imu.rsi || 0);
  const gct = Number(imu.gctMs || 0);
  const symLeft = typeof imu.gaitSymmetryLeft === 'number' && imu.gaitSymmetryLeft > 0 ? imu.gaitSymmetryLeft : 50;
  const hasData = jump > 0 || rsi > 0 || gct > 0 || (typeof imu.gaitSymmetryLeft === 'number' && imu.gaitSymmetryLeft !== 50);

  if (!hasData) {
    return { score: 0, hasData: false, symmetryDiff: 0, hasAsymmetryRisk: false, labelFa: 'داده سنسور ثبت نشده' };
  }

  const symmetryDiff = Number(Math.abs((100 - symLeft) - symLeft).toFixed(1));
  const hasAsymmetryRisk = symmetryDiff > 10;

  const subScores: number[] = [];
  if (jump > 0) {
    subScores.push(Math.min(100, Math.max(25, Math.round((jump / 55) * 100))));
  }
  if (rsi > 0) {
    subScores.push(Math.min(100, Math.max(25, Math.round((rsi / 2.4) * 100))));
  }
  if (gct > 0) {
    // Lower GCT (< 200ms) is better for reactive athletes
    const gctScore = gct <= 180 ? 96 : gct <= 220 ? 84 : gct <= 260 ? 70 : Math.max(30, Math.round(70 - (gct - 260) * 0.3));
    subScores.push(gctScore);
  }
  // Symmetry contribution
  const symScore = symmetryDiff <= 4 ? 96 : symmetryDiff <= 8 ? 82 : symmetryDiff <= 10 ? 68 : Math.max(25, Math.round(68 - (symmetryDiff - 10) * 4));
  subScores.push(symScore);

  let score = Math.round(subScores.reduce((a, b) => a + b, 0) / subScores.length);
  if (hasAsymmetryRisk) score = Math.max(25, score - 10);

  let labelFa = 'عملکرد عصبی-عضلانی مطلوب (Gait Pro)';
  if (hasAsymmetryRisk) labelFa = `هشدار عدم تقارن گام/فرود (${symmetryDiff}% > 10%)`;
  else if (score >= 85) labelFa = 'واکنش‌پذیری و تقارن عالی (Gait Pro)';
  else if (score < 60) labelFa = 'نیاز به بهبود توان واکنشی و مکانیک فرود';

  return { score, hasData: true, symmetryDiff, hasAsymmetryRisk, labelFa };
}

/**
 * Y-Balance Test (Dynamic Balance & Motor Control)
 * Formula Composite Score (%) = ((Anterior + Posteromedial + Posterolateral) / (3 * Limb Length)) * 100
 * A difference above 4 cm is a screening flag, not a diagnosis or fixed injury probability.
 */
export function calculateYBalance(
  limbLengthR: number,
  limbLengthL: number,
  antR: number,
  antL: number,
  pmR: number,
  pmL: number,
  plR: number,
  plL: number
): {
  rightComposite: number;
  leftComposite: number;
  avgComposite: number;
  antAsymmetry: number;
  hasRisk: boolean;
  compAsymmetry: number;
  score: number;
  labelFa: string;
} {
  const lenR = limbLengthR || 90;
  const lenL = limbLengthL || 90;

  const rightComposite = Number((((antR + pmR + plR) / (3 * lenR)) * 100).toFixed(1));
  const leftComposite = Number((((antL + pmL + plL) / (3 * lenL)) * 100).toFixed(1));
  const avgComposite = Number(((rightComposite + leftComposite) / 2).toFixed(1));

  const antAsymmetry = Number(Math.abs(antR - antL).toFixed(1));
  const compAsymmetry = Number(Math.abs(rightComposite - leftComposite).toFixed(1));
  const hasRisk = antAsymmetry > 4.0 || compAsymmetry > 4.0;

  let score = 50;
  let labelFa = 'متوسط';

  // Benchmark for composite: ≥ 95-100% is great for athletic populations
  if (avgComposite >= 98 && !hasRisk) {
    score = Math.min(100, Math.round(92 + (avgComposite - 98) * 1.2));
    labelFa = 'عالی و تعادل پویا متقارن و بی‌نقص';
  } else if (avgComposite >= 90 && !hasRisk) {
    score = Math.round(80 + ((avgComposite - 90) / 8) * 12);
    labelFa = 'خوب و بدون عدم‌تقارن پرخطر';
  } else if (avgComposite >= 80) {
    score = Math.round(65 + ((avgComposite - 80) / 10) * 15);
    labelFa = hasRisk ? 'متوسط همراه با عدم تقارن نیازمند اصلاح' : 'متوسط';
  } else {
    score = Math.max(20, Math.round((avgComposite / 80) * 65));
    labelFa = 'نیاز به تمرینات ثبات مفصل و کنترل عصبی-عضلانی';
  }

  // Deduct score if high asymmetry risk exists
  if (hasRisk) {
    score = Math.max(20, score - 12);
  }

  return {
    rightComposite,
    leftComposite,
    avgComposite,
    antAsymmetry,
    hasRisk,
    compAsymmetry,
    score,
    labelFa
  };
}

/**
 * Master calculation uniting all active (non-ignored) factors into the General Physical Readiness Index.
 * Any ignored test receives 0 weight and the remaining active weights are renormalized to 100%.
 */
export function calculateAllFitnessMetrics(athlete: AthleteData): CalculatedMetrics {
  const ignored = athlete.ignoredTests || {};
  const bmiResult = calculateBmi(athlete.weight, athlete.height);
  const whrResult = calculateWhr(athlete.waist, athlete.hip, athlete.gender);
  const strengthResult = calculateOneRm(
    athlete.threeRmWeight,
    athlete.weight,
    athlete.threeRmReps ?? 3,
    athlete.gender,
    athlete.age,
    athlete.threeRmExercise
  );
  const pushUpResult = scorePushUps(athlete.pushUps, athlete.gender, athlete.age);
  const curlUpResult = scoreCurlUps(athlete.curlsUp, athlete.gender, athlete.age);
  const cindyResult = scoreCindy(athlete.cindyRounds, athlete.cindyExtraReps, athlete.gender);
  const imuResult = scoreImu(athlete.imu);
  const yBalanceResult = calculateYBalance(
    athlete.limbLengthRight,
    athlete.limbLengthLeft,
    athlete.anteriorRight,
    athlete.anteriorLeft,
    athlete.posteromedialRight,
    athlete.posteromedialLeft,
    athlete.posterolateralRight,
    athlete.posterolateralLeft
  );

  // Domain Scores (0-100) — Plank removed
  const bodyCompScore = Math.round(bmiResult.score * 0.5 + whrResult.score * 0.5);

  let muscularEnduranceScore = 0;
  const pushActive = !ignored.pushUps && athlete.pushUps > 0;
  const curlActive = !ignored.curlsUp && athlete.curlsUp > 0;
  if (pushActive && curlActive) {
    muscularEnduranceScore = Math.round(pushUpResult.score * 0.55 + curlUpResult.score * 0.45);
  } else if (pushActive) {
    muscularEnduranceScore = pushUpResult.score;
  } else if (curlActive) {
    muscularEnduranceScore = curlUpResult.score;
  }

  const strengthScore = strengthResult.score;
  const cardioScore = cindyResult.score;
  const balanceScore = yBalanceResult.score;
  const imuScore = imuResult.score;

  // Dynamic Weight Renormalization (ignored tests carry 0 weight)
  const ignoredDomainLabelsFa: string[] = [];
  const activeWeightedDomains: Array<{ score: number; weight: number }> = [];

  if (!ignored.bodyComposition && athlete.weight > 0 && athlete.height > 0) {
    activeWeightedDomains.push({ score: bodyCompScore, weight: 0.15 });
  } else {
    ignoredDomainLabelsFa.push('ترکیب بدنی');
  }

  if (pushActive || curlActive) {
    activeWeightedDomains.push({ score: muscularEnduranceScore, weight: 0.20 });
  } else {
    ignoredDomainLabelsFa.push('استقامت عضلانی');
  }

  if (!ignored.strength && athlete.threeRmWeight > 0) {
    activeWeightedDomains.push({ score: strengthScore, weight: 0.20 });
  } else {
    ignoredDomainLabelsFa.push('قدرت بیشینه (3RM)');
  }

  if (!ignored.cindy && cindyResult.totalReps > 0) {
    activeWeightedDomains.push({ score: cardioScore, weight: 0.25 });
  } else {
    ignoredDomainLabelsFa.push('بنچمارک Cindy');
  }

  if (!ignored.yBalance && (athlete.anteriorRight > 0 || athlete.anteriorLeft > 0)) {
    activeWeightedDomains.push({ score: balanceScore, weight: 0.20 });
  } else {
    ignoredDomainLabelsFa.push('تعادل پویا (Y-Balance)');
  }

  if (!ignored.imu && imuResult.hasData) {
    activeWeightedDomains.push({ score: imuScore, weight: 0.15 });
  } else if (ignored.imu) {
    ignoredDomainLabelsFa.push('سنسور IMU (Gait Pro)');
  }

  const totalWeight = activeWeightedDomains.reduce((sum, d) => sum + d.weight, 0);
  const overallReadinessScore =
    totalWeight > 0
      ? Math.round(activeWeightedDomains.reduce((sum, d) => sum + d.score * d.weight, 0) / totalWeight)
      : 0;

  let readinessTier: CalculatedMetrics['readinessTier'] = 'good';
  let readinessTierLabelFa = 'آمادگی جسمانی مطلوب';
  let readinessTierLabelEn = 'Good Condition';
  let summaryRecommendationFa = 'فرد از وضعیت آمادگی عمومی مناسبی برخوردار است و می‌تواند تمرینات پیشرونده را ادامه دهد.';

  if (overallReadinessScore >= 88) {
    readinessTier = 'elite';
    readinessTierLabelFa = 'آمادگی جسمانی در سطح عالی و ورزشکاری (Elite)';
    readinessTierLabelEn = 'Elite Condition';
    summaryRecommendationFa = 'عملکرد بیومکانیکی، متابولیک و قدرتی در سطح بسیار بالا قرار دارد. آماده برای برنامه‌های تخصصی با شدت بالا و رقابت.';
  } else if (overallReadinessScore >= 75) {
    readinessTier = 'excellent';
    readinessTierLabelFa = 'آمادگی بسیار خوب و سطح بالا';
    readinessTierLabelEn = 'Excellent Condition';
    summaryRecommendationFa = 'سطح عمومی آمادگی عالی است. تعادل مناسبی میان قدرت، استقامت و ظرفیت متابولیک مشاهده می‌شود.';
  } else if (overallReadinessScore >= 60) {
    readinessTier = 'good';
    readinessTierLabelFa = 'آمادگی جسمانی متوسط رو به خوب (Fit)';
    readinessTierLabelEn = 'Good / Fit';
    summaryRecommendationFa = 'آمادگی عمومی در وضعیت سالم و قابل قبول قرار دارد. تقویت بخش‌های با امتیاز پایین‌تر عملکرد را به سطح بعد ارتقا می‌دهد.';
  } else if (overallReadinessScore >= 45) {
    readinessTier = 'moderate';
    readinessTierLabelFa = 'آمادگی متوسط (نیاز به بهبود و تمرین ساختاریافته)';
    readinessTierLabelEn = 'Moderate';
    summaryRecommendationFa = 'نیاز به تمرکز روی اصلاح ترکیب بدنی، تقویت قدرت پایه و ارتقای ظرفیت متابولیک Cindy.';
  } else {
    readinessTier = 'needs_improvement';
    readinessTierLabelFa = 'سطح پایه / نیازمند برنامه آماده‌سازی اولیه';
    readinessTierLabelEn = 'Needs Improvement';
    summaryRecommendationFa = 'پیشنهاد می‌شود تمرینات با شدت ملایم و تمرکز بر ثبات مفاصل، تقارن حرکتی و آماده‌سازی پایه آغاز شود.';
  }

  return {
    bmi: bmiResult.bmi,
    bmiCategory: bmiResult.category,
    bmiCategoryLabelFa: bmiResult.categoryFa,
    bmiCategoryLabelEn: bmiResult.categoryEn,
    bmiScore: bmiResult.score,

    whr: whrResult.whr,
    whrCategory: whrResult.category,
    whrCategoryLabelFa: whrResult.categoryFa,
    whrCategoryLabelEn: whrResult.categoryEn,
    whrScore: whrResult.score,

    estimatedOneRmEpley: strengthResult.epley,
    estimatedOneRmBrzycki: strengthResult.brzycki,
    estimatedOneRmAverage: strengthResult.average,
    strengthToWeightRatio: strengthResult.ratio,
    strengthScore: strengthResult.score,
    strengthCategoryLabelFa: strengthResult.labelFa,

    pushUpScore: pushUpResult.score,
    pushUpPercentileLabelFa: pushUpResult.labelFa,
    pushUpRating: pushUpResult.rating,

    curlsUpScore: curlUpResult.score,
    curlsUpRatingLabelFa: curlUpResult.labelFa,

    plankScore: 0,
    plankRatingLabelFa: 'حذف‌شده از پروتکل',

    muscularEnduranceScore,

    cindyTotalReps: cindyResult.totalReps,
    cindyRoundsDisplay: cindyResult.roundsDisplay,
    cindyScore: cindyResult.score,
    cindyRatingLabelFa: cindyResult.labelFa,

    ymcaScore: cindyResult.score,
    ymcaRatingLabelFa: cindyResult.labelFa,
    estimatedVo2Max: cindyResult.vo2Max,
    ymcaRating: cindyResult.rating,

    imuScore: imuResult.score,
    imuHasData: imuResult.hasData,
    imuSymmetryDiff: imuResult.symmetryDiff,
    imuHasAsymmetryRisk: imuResult.hasAsymmetryRisk,
    imuRatingLabelFa: imuResult.labelFa,

    yBalanceRightComposite: yBalanceResult.rightComposite,
    yBalanceLeftComposite: yBalanceResult.leftComposite,
    yBalanceAverageComposite: yBalanceResult.avgComposite,
    anteriorAsymmetry: yBalanceResult.antAsymmetry,
    hasAnteriorAsymmetryRisk: yBalanceResult.hasRisk,
    compositeAsymmetry: yBalanceResult.compAsymmetry,
    yBalanceScore: yBalanceResult.score,
    yBalanceRatingLabelFa: yBalanceResult.labelFa,

    overallReadinessScore,
    activeTestsCount: activeWeightedDomains.length,
    ignoredDomainLabelsFa,
    readinessTier,
    readinessTierLabelFa,
    readinessTierLabelEn,
    summaryRecommendationFa,

    domainScores: {
      bodyComposition: ignored.bodyComposition ? 0 : bodyCompScore,
      muscularEndurance: pushActive || curlActive ? muscularEnduranceScore : 0,
      coreStability: imuResult.hasData && !ignored.imu ? imuScore : (curlActive ? curlUpResult.score : 0),
      muscularStrength: ignored.strength ? 0 : strengthScore,
      cardiorespiratory: ignored.cindy ? 0 : cardioScore,
      dynamicBalance: ignored.yBalance ? 0 : balanceScore,
    },
  };
}

/**
 * Returns detailed formula explanations for educational & transparent inspection
 */
export function getFormulaExplanations(athlete: AthleteData, metrics: CalculatedMetrics): FormulaExplanation[] {
  return [
    {
      name: 'BMI (Body Mass Index)',
      nameFa: 'شاخص توده بدنی (BMI)',
      latexFormula: 'BMI = Weight (kg) / [Height (m)]²',
      excelFormula: `=ROUND(E${'{row}'}/((D${'{row}'}/100)^2), 2)`,
      descriptionFa: 'سنجش نسبت وزن به مجذور قد؛ حدود WHO برای بزرگسالان استفاده می‌شود و برای ورزشکاران تفسیر ترکیبی لازم است.',
      inputsUsed: [`وزن: ${athlete.weight} کیلوگرم`, `قد: ${athlete.height} سانتی‌متر`],
      calculatedValue: `${metrics.bmi} kg/m² (${metrics.bmiCategoryLabelFa})`,
      normativeContextFa: '۱۸.۵ تا ۲۴.۹ وزن نرمال، ۲۵ تا ۲۹.۹ اضافه‌وزن، ۳۰+ چاقی.',
    },
    {
      name: 'Waist-to-Hip Ratio (WHR)',
      nameFa: 'نسبت دور کمر به باسن (WHR)',
      latexFormula: 'WHR = Waist (cm) / Hip (cm)',
      excelFormula: `=ROUND(F${'{row}'}/G${'{row}'}, 2)`,
      descriptionFa: 'شاخص توزیع چربی مرکزی و پیش‌بینی‌کننده سلامت متابولیک و قلبی-عروقی.',
      inputsUsed: [`دور کمر: ${athlete.waist} سانتی‌متر`, `دور باسن: ${athlete.hip} سانتی‌متر`],
      calculatedValue: `${metrics.whr} (${metrics.whrCategoryLabelFa})`,
      normativeContextFa: 'آقایان کمتر از ۰.۹۰ و بانوان کمتر از ۰.۸۰ محدوده کم‌خطر است.',
    },
    {
      name: '1RM Estimation (Dynamic Weight & Reps)',
      nameFa: 'تخمین ۱ تکرار بیشینه (1RM) از روی وزنه و حداکثر تکرار',
      latexFormula: 'Epley: W × (1 + R/30)  |  Brzycki: W / (1.0278 − 0.0278 × R)',
      excelFormula: `=ROUND(AVERAGE(W*(1+R/30), W/(1.0278-0.0278*R)), 1)`,
      descriptionFa: 'محاسبه حداکثر وزنه قابل جابجایی در یک تکرار بر اساس بیشترین وزنه و حداکثر تکرار اجراشده با ترکیب دو فرمول معتبر اپلی و برزیکی.',
      inputsUsed: [
        `وزنه رکورد: ${athlete.threeRmWeight} کیلوگرم`,
        `تعداد تکرار: ${athlete.threeRmReps ?? 3} تکرار`,
        `وزن بدن: ${athlete.weight} کیلوگرم`,
      ],
      calculatedValue: `تخمین: ${metrics.estimatedOneRmAverage} کیلوگرم (${metrics.strengthToWeightRatio}x وزن بدن)`,
      normativeContextFa: 'نسبت ۱.۵ تا ۲ برابر وزن بدن در حرکات پایه نشانه قدرت پیشرفته است.',
    },
    {
      name: 'CrossFit Cindy Benchmark (AMRAP 20 min)',
      nameFa: 'بنچمارک کراس‌فیت Cindy (۲۰ دقیقه AMRAP)',
      latexFormula: 'Total Reps = (Rounds × 30) + Extra Reps  |  5 Pull-ups + 10 Push-ups + 15 Air Squats',
      excelFormula: `=ROUND((Rounds*30)+ExtraReps, 0)`,
      descriptionFa: 'آزمون استاندارد استقامت متابولیک و عضلانی کراس‌فیت در ۲۰ دقیقه؛ جایگزین تست پله برای محیط باکس.',
      inputsUsed: [`راند کامل: ${athlete.cindyRounds || 0}`, `تکرار اضافه: ${athlete.cindyExtraReps || 0}`],
      calculatedValue: `${metrics.cindyRoundsDisplay} (${metrics.cindyTotalReps} تکرار) — ${metrics.cindyRatingLabelFa}`,
      normativeContextFa: 'آقایان ۲۰+ راند و بانوان ۱۷+ راند در سطح RX / عالی ارزیابی می‌شوند.',
    },
    {
      name: 'Gait Pro IMU Sensor Metrics',
      nameFa: 'سنجش بیومکانیک با سنسور IMU (Gait Pro)',
      latexFormula: 'Asymmetry (%) = |Right% - Left%|  |  RSI = Flight Time / Ground Contact Time',
      excelFormula: `=ABS((100-LeftSym)-LeftSym)`,
      descriptionFa: 'ارزیابی توان واکنشی (RSI)، ارتفاع پرش، زمان تماس با زمین (GCT) و تقارن گام/فرود با سنسور Gait Pro.',
      inputsUsed: [
        `ارتفاع پرش: ${athlete.imu?.jumpHeightCm || 0} cm`,
        `RSI: ${athlete.imu?.rsi || 0}`,
        `GCT: ${athlete.imu?.gctMs || 0} ms`,
      ],
      calculatedValue: metrics.imuHasData ? `امتیاز ${metrics.imuScore} | اختلاف تقارن: ${metrics.imuSymmetryDiff}%` : 'داده سنسور ثبت نشده',
      normativeContextFa: 'اختلاف تقارن بالای ۱۰٪ به‌عنوان پرچم ریسک آسیب در نظر گرفته می‌شود.',
    },
    {
      name: 'Clinical Screening & Normative Evaluation',
      nameFa: 'معماری ارزیابی بالینی و هنجاری (WHO · ACSM · NSCA · Cook/Plisky)',
      latexFormula: 'Screening (FMS / Y-B Traffic Light)  |  Age/Sex Normative Profile',
      excelFormula: `=WHO / ACSM / NSCA-ExRx Lookup Tables`,
      descriptionFa: 'به‌جای نمره تجمیعی دلخواه از ۱۰۰، پرچم‌های ریسک غربالگری (FMS و Y-Balance) کاملاً از پروفایل عملکردی (ترکیب بدنی، قدرت 1RM، استقامت و توان کاری Cindy) تفکیک و بر اساس جداول مرجع علمی رده‌بندی می‌شوند.',
      inputsUsed: [`رده سنی ACSM: ${athlete.age < 30 ? '20-29' : athlete.age < 40 ? '30-39' : athlete.age < 50 ? '40-49' : athlete.age < 60 ? '50-59' : '60+'}`, `جنسیت: ${athlete.gender === 'male' ? 'مرد' : 'زن'}`],
      calculatedValue: 'گزارش استاندارد (Traffic Light + Normative Tiers)',
      normativeContextFa: 'مبتنی بر استانداردهای معتبر WHO، ACSM، NSCA/ExRx، Cook (FMS) و Plisky (Y-Balance).',
    },
  ];
}
