export interface BmiResult {
  bmi: number | null;
  category: string;
}

export interface Flag {
  source: string;
  level: 'HIGH' | 'MODERATE' | 'LOW';
  message: string;
}

export interface RiskResult {
  riskLevel: 'GREEN' | 'YELLOW' | 'RED';
  riskTitle: string;
  recommendation: string;
  positiveParqCount: number;
  flags: Flag[];
  warnings: Flag[];
}

export interface YBalanceRiskInput {
  limbLengthRightCm: number;
  limbLengthLeftCm: number;
  anteriorRightCm: number;
  anteriorLeftCm: number;
  posteromedialRightCm: number;
  posteromedialLeftCm: number;
  posterolateralRightCm: number;
  posterolateralLeftCm: number;
}

export interface YBalanceComputed {
  compositeRightPct: number;
  compositeLeftPct: number;
  anteriorAsymmetryCm: number;
  posteromedialAsymmetryCm: number;
  posterolateralAsymmetryCm: number;
  riskLevel: 'GREEN' | 'YELLOW' | 'RED';
  flags: Flag[];
}

export interface FmsRiskInput {
  total?: number | null;
  hasPain?: boolean;
  hasZero?: boolean;
  hasOne?: boolean;
  hasAsymmetry?: boolean;
}

export type RiskData = {
  parq?: Record<string, unknown>;
  medicalConditions?: { chronicConditions?: string[] };
  injuries?: { affectedAreas?: string[]; hasSymptoms?: unknown };
  surgeries?: { hadSurgery?: unknown; surgeryType?: string; surgeryDate?: string };
  medications?: Array<{ name?: string }>;
  yBalance?: YBalanceRiskInput;
  fms?: FmsRiskInput;
};

export function evaluateYBalance(input: YBalanceRiskInput): YBalanceComputed {
  const lenR = input.limbLengthRightCm > 0 ? input.limbLengthRightCm : 90;
  const lenL = input.limbLengthLeftCm > 0 ? input.limbLengthLeftCm : 90;
  const compositeRightPct = Number(
    (((input.anteriorRightCm + input.posteromedialRightCm + input.posterolateralRightCm) / (3 * lenR)) * 100).toFixed(1)
  );
  const compositeLeftPct = Number(
    (((input.anteriorLeftCm + input.posteromedialLeftCm + input.posterolateralLeftCm) / (3 * lenL)) * 100).toFixed(1)
  );
  const anteriorAsymmetryCm = Number(Math.abs(input.anteriorRightCm - input.anteriorLeftCm).toFixed(1));
  const posteromedialAsymmetryCm = Number(Math.abs(input.posteromedialRightCm - input.posteromedialLeftCm).toFixed(1));
  const posterolateralAsymmetryCm = Number(Math.abs(input.posterolateralRightCm - input.posterolateralLeftCm).toFixed(1));

  const flags: Flag[] = [];
  if (anteriorAsymmetryCm > 4) {
    flags.push({
      source: 'Y-Balance',
      level: 'HIGH',
      message: `عدم تقارن قدامی برابر ${anteriorAsymmetryCm} سانتی‌متر (> ۴ سانتی‌متر — افزایش ریسک آسیب اندام تحتانی)`,
    });
  }
  const minComposite = Math.min(compositeRightPct, compositeLeftPct);
  if (minComposite < 89) {
    flags.push({
      source: 'Y-Balance',
      level: 'HIGH',
      message: `امتیاز ترکیبی پایین‌تر از ۸۹٪ (${minComposite}%) — نیازمند مداخله ثبات پویا`,
    });
  } else if (minComposite < 94) {
    flags.push({
      source: 'Y-Balance',
      level: 'MODERATE',
      message: `امتیاز ترکیبی کمتر از ۹۴٪ (${minComposite}%) — احتیاط برای ورزشکاران پرفشار`,
    });
  }

  const riskLevel: 'GREEN' | 'YELLOW' | 'RED' = flags.some(f => f.level === 'HIGH')
    ? 'RED'
    : flags.some(f => f.level === 'MODERATE')
      ? 'YELLOW'
      : 'GREEN';

  return {
    compositeRightPct,
    compositeLeftPct,
    anteriorAsymmetryCm,
    posteromedialAsymmetryCm,
    posterolateralAsymmetryCm,
    riskLevel,
    flags,
  };
}

const asBool = (v: unknown): boolean => v === true || v === 'true';

export function calculateBMI(weightKg: number, heightCm: number): BmiResult {
  if (!weightKg || !heightCm || heightCm <= 0) return { bmi: null, category: 'نامشخص' };
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  let category = 'وزن طبیعی';
  if (bmi < 18.5) category = 'کمبود وزن';
  else if (bmi >= 25 && bmi < 30) category = 'اضافه وزن';
  else if (bmi >= 30) category = 'چاقی';
  return { bmi, category };
}

export function evaluateRisk(data: RiskData): RiskResult {
  const flags: Flag[] = [];
  const warnings: Flag[] = [];

  const parq = data.parq || {};
  const medical = data.medicalConditions || {};
  const injuries = data.injuries || {};
  const surgeries = data.surgeries || {};
  const medications = data.medications || [];

  const parqQuestions = [
    { key: 'q1_heart_condition', title: 'تشخیص مشکل قلبی توسط پزشک' },
    { key: 'q2_chest_pain_activity', title: 'درد قفسه سینه هنگام فعالیت' },
    { key: 'q3_chest_pain_rest', title: 'درد قفسه سینه در حالت استراحت' },
    { key: 'q4_dizziness_balance', title: 'سرگیجه، عدم تعادل یا بیهوشی' },
    { key: 'q5_bone_joint_problem', title: 'آسیب استخوانی، مفصلی یا عضلانی با تشدید در تمرین' },
    { key: 'q6_blood_pressure_meds', title: 'مصرف دارو برای فشار خون یا بیماری قلبی' },
    { key: 'q7_other_reasons', title: 'دلایل پزشکی دیگر منع فعالیت بدنی' },
  ];

  let positiveParqCount = 0;
  for (const q of parqQuestions) {
    if (asBool(parq[q.key])) {
      positiveParqCount++;
      flags.push({ source: 'PAR-Q', level: 'HIGH', message: q.title });
    }
  }

  const chronicList = medical.chronicConditions || [];
  const highRiskConditions = ['بیماری قلبی', 'بیماری عروق کرونر', 'فشار خون بالا'];
  const moderateRiskConditions = ['دیابت', 'بیماری تنفسی', 'بیماری کلیوی', 'بیماری متابولیک', 'کلسترول بالا'];

  chronicList.forEach(c => {
    if (highRiskConditions.some(h => c.includes(h))) {
      flags.push({ source: 'سابقه بیماری', level: 'HIGH', message: `ابتلا به ${c}` });
    } else if (moderateRiskConditions.some(m => c.includes(m))) {
      warnings.push({ source: 'سابقه بیماری', level: 'MODERATE', message: `ابتلا به ${c}` });
    }
  });

  const affectedAreas = injuries.affectedAreas || [];
  if (affectedAreas.length > 0) {
    const hasSymptoms = asBool(injuries.hasSymptoms);
    warnings.push({
      source: 'سیستم اسکلتی-عضلانی',
      level: hasSymptoms ? 'MODERATE' : 'LOW',
      message: `سابقه آسیب در نواحی: ${affectedAreas.join('، ')} ${hasSymptoms ? '(با علائم فعال)' : '(بهبود یافته)'}`,
    });
  }

  if (asBool(surgeries.hadSurgery)) {
    warnings.push({
      source: 'سابقه جراحی',
      level: 'MODERATE',
      message: `سابقه عمل جراحی: ${surgeries.surgeryType || 'ذکر نشده'} (${surgeries.surgeryDate || 'تاریخ نامشخص'})`,
    });
  }

  if (medications.length > 0) {
    warnings.push({
      source: 'داروها',
      level: 'MODERATE',
      message: `مصرف ${medications.length} عنوان دارو: ${medications.map(m => m.name).filter(Boolean).join('، ')}`,
    });
  }

  // Y-Balance integration
  if (data.yBalance) {
    const ybt = evaluateYBalance(data.yBalance);
    for (const f of ybt.flags) {
      if (f.level === 'HIGH') flags.push(f);
      else warnings.push(f);
    }
  }

  // FMS integration (Cook et al.)
  if (data.fms) {
    if (data.fms.hasPain || data.fms.hasZero) {
      flags.push({ source: 'FMS', level: 'HIGH', message: 'گزارش درد یا امتیاز ۰ در غربالگری حرکتی FMS' });
    }
    if (data.fms.hasOne || data.fms.hasAsymmetry) {
      flags.push({ source: 'FMS', level: 'HIGH', message: 'وجود نمره ۱ یا عدم تقارن راست/چپ در غربالگری FMS' });
    } else if (typeof data.fms.total === 'number' && data.fms.total <= 14) {
      warnings.push({ source: 'FMS', level: 'MODERATE', message: 'نمره کل FMS پایین‌تر یا مساوی ۱۴ (نیاز به توجه)' });
    }
  }

  let riskLevel: RiskResult['riskLevel'] = 'GREEN';
  let riskTitle = 'کم‌خطر (مجاز برای ارزیابی و فعالیت ورزشی)';
  let recommendation = 'مراجع محترم دارای شرایط عمومی مطلوب جهت آغاز تمرینات و ارزیابی‌های پیشرفته ورزشی می‌باشد.';

  if (flags.some(f => f.level === 'HIGH') || positiveParqCount > 0) {
    riskLevel = 'RED';
    riskTitle = 'پرخطر (نیازمند بررسی تخصصی و مجوز کتبی پزشک)';
    recommendation = 'با توجه به پاسخ مثبت در پرسشنامه PAR-Q یا وجود علائم پرخطر قلبی-عروقی، شروع هرگونه تمرین فشرده منوط به بررسی و اخذ تاییدیه کتبی از پزشک متخصص است.';
  } else if (warnings.some(w => w.level === 'MODERATE')) {
    riskLevel = 'YELLOW';
    riskTitle = 'ریسک متوسط (نیازمند احتیاط و برنامه تمرینی اصلاحی)';
    recommendation = 'مراجع واجد شرایط تمرین با کنترل بار و اعمال ملاحظات ارگونومیک، موبیلیتی و اصلاحی با نظارت مربی مجرب است.';
  }

  return { riskLevel, riskTitle, recommendation, positiveParqCount, flags, warnings };
}

// ============================================================================
// Age/Sex-Stratified Normative Evaluators (Synced with Frontend Standards)
// ============================================================================

export type ServerAcsmAgeGroup = '20-29' | '30-39' | '40-49' | '50-59' | '60+';
export type ServerGender = 'male' | 'female';
export type ServerStrengthExercise = 'bench' | 'squat' | 'deadlift';

/** Maps age to ACSM brackets (< 20 temporarily uses '20-29'). */
export function resolveAcsmAgeGroup(age: number): ServerAcsmAgeGroup {
  const a = Number.isFinite(age) ? age : 25;
  if (a < 30) return '20-29';
  if (a < 40) return '30-39';
  if (a < 50) return '40-49';
  if (a < 60) return '50-59';
  return '60+';
}

const SERVER_PUSHUP_NORMS: Record<ServerGender, Record<ServerAcsmAgeGroup, readonly [number, number, number, number]>> = {
  male: { '20-29': [17, 22, 29, 36], '30-39': [12, 17, 22, 30], '40-49': [10, 13, 17, 25], '50-59': [7, 10, 13, 21], '60+': [5, 8, 11, 18] },
  female: { '20-29': [10, 15, 21, 30], '30-39': [8, 13, 20, 27], '40-49': [5, 11, 15, 24], '50-59': [2, 7, 11, 21], '60+': [2, 5, 12, 17] },
};

const SERVER_CURLUP_NORMS: Record<ServerGender, Record<ServerAcsmAgeGroup, readonly [number, number, number, number]>> = {
  male: { '20-29': [29, 35, 42, 50], '30-39': [24, 30, 36, 45], '40-49': [19, 25, 31, 40], '50-59': [14, 20, 26, 35], '60+': [10, 15, 21, 30] },
  female: { '20-29': [24, 30, 36, 44], '30-39': [19, 25, 31, 39], '40-49': [14, 20, 26, 34], '50-59': [10, 15, 21, 29], '60+': [7, 12, 17, 24] },
};

const SERVER_STRENGTH_BASE: Record<ServerStrengthExercise, Record<ServerGender, readonly [number, number, number, number]>> = {
  bench: { male: [0.65, 0.90, 1.20, 1.50], female: [0.40, 0.55, 0.75, 1.00] },
  squat: { male: [0.85, 1.20, 1.55, 2.00], female: [0.60, 0.85, 1.15, 1.50] },
  deadlift: { male: [1.00, 1.40, 1.80, 2.30], female: [0.70, 1.00, 1.35, 1.75] },
};

const SERVER_STRENGTH_AGE_FACTOR: Record<ServerAcsmAgeGroup, number> = {
  '20-29': 1.0,
  '30-39': 0.96,
  '40-49': 0.90,
  '50-59': 0.82,
  '60+': 0.72,
};

export function evaluateMuscularEnduranceNorm(
  test: 'pushup' | 'curlup',
  reps: number,
  gender: ServerGender,
  age: number
): { ageGroup: ServerAcsmAgeGroup; levelFa: string } {
  const ageGroup = resolveAcsmAgeGroup(age);
  const [fair, good, veryGood, excellent] =
    test === 'pushup' ? SERVER_PUSHUP_NORMS[gender][ageGroup] : SERVER_CURLUP_NORMS[gender][ageGroup];
  const r = Number.isFinite(reps) ? reps : 0;
  const levelFa = r >= excellent ? 'عالی' : r >= veryGood ? 'بسیار خوب' : r >= good ? 'خوب' : r >= fair ? 'متوسط' : 'ضعیف';
  return { ageGroup, levelFa };
}

export function evaluateRelativeStrengthNorm(
  ratio: number,
  gender: ServerGender,
  age: number,
  exerciseName?: string
): { ageGroup: ServerAcsmAgeGroup; exercise: ServerStrengthExercise; levelFa: string } {
  const text = String(exerciseName || '').toLowerCase();
  const exercise: ServerStrengthExercise =
    text.includes('پرس') || text.includes('سینه') || text.includes('bench')
      ? 'bench'
      : text.includes('ددلیفت') || text.includes('لیفت') || text.includes('deadlift')
        ? 'deadlift'
        : 'squat';
  const ageGroup = resolveAcsmAgeGroup(age);
  const f = SERVER_STRENGTH_AGE_FACTOR[ageGroup];
  const [novice, inter, adv, elite] = SERVER_STRENGTH_BASE[exercise][gender].map(v => v * f);
  const r = Number.isFinite(ratio) ? ratio : 0;
  const levelFa = r >= elite ? 'نخبه' : r >= adv ? 'پیشرفته' : r >= inter ? 'متوسط' : r >= novice ? 'نوسا' : 'مبتدی';
  return { ageGroup, exercise, levelFa };
}
