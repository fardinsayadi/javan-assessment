import {FmsAssessment, FmsScore} from '../types/fitness';

export type FmsMovementKey = 'deepSquat' | 'hurdleStep' | 'inlineLunge' | 'shoulderMobility' | 'activeStraightLegRaise' | 'trunkStabilityPushUp' | 'rotaryStability';

export interface FmsResult {
  complete: boolean;
  total: number | null;
  finalScores: Record<FmsMovementKey, number | null>;
  asymmetryCount: number;
  hasPain: boolean;
  limitedPatternCount: number;
  status: 'incomplete' | 'pain' | 'priority' | 'review' | 'good';
  statusLabel: string;
}

export interface FmsAnalysis {
  level: 'incomplete' | 'medical' | 'restricted' | 'caution' | 'ready';
  headline: string;
  summary: string;
  priorityMovement: string | null;
  findings: string[];
  actions: string[];
}

type MovementAnalysisRow = {
  key: FmsMovementKey;
  label: string;
  score: number | null;
  right?: FmsScore;
  left?: FmsScore;
};

const minPair = (right?: FmsScore, left?: FmsScore) =>
  right === undefined || left === undefined ? null : Math.min(right, left);

export function calculateFms(data: FmsAssessment = {}): FmsResult {
  const shoulderPain = Boolean(data.shoulderClearingRightPain || data.shoulderClearingLeftPain);
  const finalScores: Record<FmsMovementKey, number | null> = {
    deepSquat: data.deepSquat ?? null,
    hurdleStep: minPair(data.hurdleStepRight, data.hurdleStepLeft),
    inlineLunge: minPair(data.inlineLungeRight, data.inlineLungeLeft),
    shoulderMobility: shoulderPain ? 0 : minPair(data.shoulderMobilityRight, data.shoulderMobilityLeft),
    activeStraightLegRaise: minPair(data.activeStraightLegRaiseRight, data.activeStraightLegRaiseLeft),
    trunkStabilityPushUp: data.extensionClearingPain ? 0 : data.trunkStabilityPushUp ?? null,
    rotaryStability: data.flexionClearingPain ? 0 : minPair(data.rotaryStabilityRight, data.rotaryStabilityLeft),
  };
  const complete = Object.values(finalScores).every(score => score !== null);
  const scores = Object.values(finalScores).filter((score): score is number => score !== null);
  const total = complete ? scores.reduce((sum, score) => sum + score, 0) : null;
  const pairs: Array<[FmsScore | undefined, FmsScore | undefined]> = [
    [data.hurdleStepRight, data.hurdleStepLeft],
    [data.inlineLungeRight, data.inlineLungeLeft],
    [data.shoulderMobilityRight, data.shoulderMobilityLeft],
    [data.activeStraightLegRaiseRight, data.activeStraightLegRaiseLeft],
    [data.rotaryStabilityRight, data.rotaryStabilityLeft],
  ];
  const asymmetryCount = pairs.filter(([right, left]) => right !== undefined && left !== undefined && right !== left).length;
  const hasPain = scores.includes(0) || shoulderPain || Boolean(data.extensionClearingPain || data.flexionClearingPain);
  const limitedPatternCount = scores.filter(score => score === 1).length;

  let status: FmsResult['status'] = 'good';
  let statusLabel = 'الگوهای حرکتی مطلوب';
  if (!complete) { status = 'incomplete'; statusLabel = 'ارزیابی ناقص است'; }
  else if (hasPain) { status = 'pain'; statusLabel = 'درد ثبت شده؛ نیازمند ارجاع تخصصی'; }
  else if (asymmetryCount > 0 || limitedPatternCount > 0) { status = 'priority'; statusLabel = 'اولویت اصلاح الگو یا عدم‌تقارن'; }
  else if ((total ?? 0) <= 14) { status = 'review'; statusLabel = 'نیازمند بررسی و تمرین اصلاحی'; }

  return {complete, total, finalScores, asymmetryCount, hasPain, limitedPatternCount, status, statusLabel};
}

export function analyzeFms(data: FmsAssessment = {}): FmsAnalysis {
  const result = calculateFms(data);
  const rows: MovementAnalysisRow[] = [
    {key: 'deepSquat', label: 'Deep Squat', score: result.finalScores.deepSquat},
    {key: 'hurdleStep', label: 'Hurdle Step', score: result.finalScores.hurdleStep, right: data.hurdleStepRight, left: data.hurdleStepLeft},
    {key: 'inlineLunge', label: 'Inline Lunge', score: result.finalScores.inlineLunge, right: data.inlineLungeRight, left: data.inlineLungeLeft},
    {key: 'shoulderMobility', label: 'Shoulder Mobility', score: result.finalScores.shoulderMobility, right: data.shoulderMobilityRight, left: data.shoulderMobilityLeft},
    {key: 'activeStraightLegRaise', label: 'Active Straight Leg Raise', score: result.finalScores.activeStraightLegRaise, right: data.activeStraightLegRaiseRight, left: data.activeStraightLegRaiseLeft},
    {key: 'trunkStabilityPushUp', label: 'Trunk Stability Push-Up', score: result.finalScores.trunkStabilityPushUp},
    {key: 'rotaryStability', label: 'Rotary Stability', score: result.finalScores.rotaryStability, right: data.rotaryStabilityRight, left: data.rotaryStabilityLeft},
  ];
  const missing = rows.filter(row => row.score === null).map(row => row.label);
  if (missing.length > 0) {
    return {
      level: 'incomplete',
      headline: 'برای تحلیل، ارزیابی FMS را کامل کنید',
      summary: `${missing.length} الگو هنوز امتیاز نهایی ندارد و نتیجه قابل اولویت‌بندی نیست.`,
      priorityMovement: null,
      findings: [`الگوهای ناقص: ${missing.join('، ')}`],
      actions: ['امتیاز هر دو سمت حرکات دوطرفه و نتیجه تست‌های پاک‌سازی درد را ثبت کنید.'],
    };
  }

  const isAsymmetric = (row: MovementAnalysisRow) =>
    row.right !== undefined && row.left !== undefined && row.right !== row.left;
  const painRows = rows.filter(row => row.score === 0);
  const asymmetricWithOne = rows.filter(row => isAsymmetric(row) && (row.right === 1 || row.left === 1));
  const scoreOneRows = rows.filter(row => row.score === 1 && !asymmetricWithOne.includes(row));
  const asymmetricAcceptable = rows.filter(row => isAsymmetric(row) && row.score !== 0 && row.score !== 1);
  const scoreTwoRows = rows.filter(row => row.score === 2 && !asymmetricAcceptable.includes(row));
  const tieBreakOrder: Record<FmsMovementKey, number> = {
    activeStraightLegRaise: 0,
    shoulderMobility: 1,
    rotaryStability: 2,
    trunkStabilityPushUp: 3,
    hurdleStep: 4,
    inlineLunge: 5,
    deepSquat: 6,
  };
  const byCorrectiveOrder = (left: MovementAnalysisRow, right: MovementAnalysisRow) => tieBreakOrder[left.key] - tieBreakOrder[right.key];
  const ranked = [
    ...painRows.sort(byCorrectiveOrder),
    ...asymmetricWithOne.sort(byCorrectiveOrder),
    ...scoreOneRows.sort(byCorrectiveOrder),
    ...asymmetricAcceptable.sort(byCorrectiveOrder),
    ...scoreTwoRows.sort(byCorrectiveOrder),
  ];
  const priorityMovement = ranked[0]?.label ?? null;

  if (painRows.length > 0 || result.hasPain) {
    return {
      level: 'medical',
      headline: 'درد در غربالگری ثبت شده است',
      summary: 'طبق منطق FMS، درد بر امتیاز کل اولویت دارد و الگوی دردناک نباید برای تمرین پرفشار مبنا قرار گیرد.',
      priorityMovement,
      findings: [
        `الگوی دردناک یا دارای امتیاز صفر: ${painRows.map(row => row.label).join('، ') || 'تست پاک‌سازی درد'}`,
        `امتیاز کل: ${result.total} از ۲۱`,
      ],
      actions: [
        'تمرین الگوی دردناک متوقف و فرد برای ارزیابی توسط متخصص سلامت ارجاع شود.',
        'پس از تعیین تکلیف درد، FMS دوباره اجرا و خط پایه جدید ثبت شود.',
      ],
    };
  }

  if (asymmetricWithOne.length > 0 || scoreOneRows.length > 0) {
    return {
      level: 'restricted',
      headline: 'محدودیت حرکتی با اولویت اصلاحی بالا',
      summary: 'وجود امتیاز ۱ یعنی الگو طبق معیار آزمون کامل نشده است؛ عدم‌تقارن همراه ۱ در اولویت بالاتری قرار می‌گیرد.',
      priorityMovement,
      findings: [
        ...(asymmetricWithOne.length ? [`عدم‌تقارن همراه امتیاز ۱: ${asymmetricWithOne.map(row => row.label).join('، ')}`] : []),
        ...(scoreOneRows.length ? [`الگوهای دارای امتیاز نهایی ۱: ${scoreOneRows.map(row => row.label).join('، ')}`] : []),
        `امتیاز کل: ${result.total} از ۲۱`,
      ],
      actions: [
        `ابتدا روی ${priorityMovement} کار شود و از افزودن بار یا شدت بالا به این الگو خودداری شود.`,
        'پس از مداخله اصلاحی، همان الگو بازآزمایی و رسیدن به حداقل امتیاز قابل‌قبول ۲ بررسی شود.',
      ],
    };
  }

  if (asymmetricAcceptable.length > 0) {
    return {
      level: 'caution',
      headline: 'الگوها قابل اجرا هستند، اما عدم‌تقارن وجود دارد',
      summary: 'ترکیب دو و سه قابل‌قبول است، ولی تفاوت سمت‌ها باید هنگام برنامه‌ریزی تمرین دیده شود.',
      priorityMovement,
      findings: [
        `عدم‌تقارن ۲/۳: ${asymmetricAcceptable.map(row => row.label).join('، ')}`,
        `امتیاز کل: ${result.total} از ۲۱`,
      ],
      actions: [
        `در ${priorityMovement} کیفیت و تقارن حرکت بر افزایش حجم و شدت مقدم باشد.`,
        'سمت‌ها جداگانه ثبت و پس از دوره تمرینی دوباره مقایسه شوند.',
      ],
    };
  }

  return {
    level: 'ready',
    headline: 'الگوهای حرکتی در محدوده قابل‌قبول هستند',
    summary: 'هیچ درد، امتیاز ۱ یا عدم‌تقارن ثبت نشده است؛ امتیاز ۲ قابل‌قبول و امتیاز ۳ اجرای بهینه محسوب می‌شود.',
    priorityMovement: scoreTwoRows[0]?.label ?? null,
    findings: [
      `امتیاز کل: ${result.total} از ۲۱`,
      ...(scoreTwoRows.length ? [`الگوهای قابل بهبود از ۲ به ۳: ${scoreTwoRows.map(row => row.label).join('، ')}`] : ['هر هفت الگو امتیاز بهینه دارند.']),
    ],
    actions: [
      'حجم و شدت تمرین به‌تدریج و با حفظ تکنیک مناسب افزایش یابد.',
      'FMS در ارزیابی دوره‌ای بعدی تکرار شود تا تغییر الگوها قابل پیگیری باشد.',
    ],
  };
}
