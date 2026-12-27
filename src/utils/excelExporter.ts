import { AthleteData, CalculatedMetrics } from '../types/fitness';
import { calculateAllFitnessMetrics } from './fitnessCalculations';
import { analyzeFms } from './fms';
import { buildThreeLayerReport } from './normativeStandards';
import { todayLocalIso } from '../lib/formatFa';

export interface ExportRow {
  name: string;
  age: number;
  gender: string;
  height: number;
  weight: number;
  waist: number;
  hip: number;
  pushUps: number;
  curlsUp: number;
  plankSec: number;
  threeRm: number;
  ymcaHr: number;
  limbLengthR: number;
  limbLengthL: number;
  antR: number;
  antL: number;
  pmR: number;
  pmL: number;
  plR: number;
  plL: number;
  date: string;
}

/**
 * Generates and downloads a complete Excel (.xlsx) file with live formulas and styling
 */
export async function downloadExcelAssessment(athletes: AthleteData[]) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();

  // Sheet 1: Main Assessment Data & Formulas
  const headers = [
    'شناسه / نام (Name)',
    'جنسیت (Gender)',
    'سن (Age)',
    'قد (Height cm)',
    'وزن (Weight kg)',
    'دور کمر (Waist cm)',
    'دور باسن (Hip cm)',
    'فرمول BMI',
    'فرمول WHR',
    'تست شنا (Push-up)',
    'تست درازنشست (Curl-up)',
    'تکرار رکورد قدرت (Reps)',
    'بیشترین وزنه (kg)',
    'تخمین 1RM پویا (kg)',
    'پروتکل Cindy (تکرار خام)',
    'سطح عملکردی Cindy',
    'طول اندام راست (cm)',
    'طول اندام چپ (cm)',
    'قدامی راست (Ant R)',
    'قدامی چپ (Ant L)',
    'خلفی‌داخلی راست (PM R)',
    'خلفی‌داخلی چپ (PM L)',
    'خلفی‌خارجی راست (PL R)',
    'خلفی‌خارجی چپ (PL L)',
    'Y-Balance راست (%)',
    'Y-Balance چپ (%)',
    'عدم تقارن قدامی (cm)',
    'وضعیت غربالگری (FMS/Y-B)',
    'تاریخ تست (Date)',
    'FMS - Deep Squat',
    'FMS - Hurdle Step',
    'FMS - Inline Lunge',
    'FMS - Shoulder Mobility',
    'FMS - Active Straight Leg Raise',
    'FMS - Trunk Stability Push-Up',
    'FMS - Rotary Stability',
    'FMS Total (0-21)',
    'FMS Asymmetry Count',
    'FMS Pain',
    'FMS Analysis',
    'FMS Priority Pattern'
  ];

  const rowsData: Array<Array<string | number | null | {formula: string; result: number}>> = [headers];

  athletes.forEach((ath, index) => {
    const rowNum = index + 2; // Excel 1-based index (header is row 1)
    const metrics = calculateAllFitnessMetrics(ath);
    const clinical = buildThreeLayerReport(ath, metrics);
    const fms = clinical.screening.fms;
    const fmsAnalysis = analyzeFms(ath.fms);
    const reps = ath.threeRmReps ?? 3;

    const row = [
      ath.name || `ورزشکار ${index + 1}`,
      ath.gender === 'male' ? 'مرد (Male)' : 'زن (Female)',
      ath.age,
      ath.height,
      ath.weight,
      ath.waist,
      ath.hip,
      // Excel Formula for BMI: Weight / (Height/100)^2 (Column E is Weight, Column D is Height)
      { formula: `ROUND(E${rowNum}/((D${rowNum}/100)^2), 2)`, result: metrics.bmi },
      // Excel Formula for WHR: Waist / Hip (Column F is Waist, Column G is Hip)
      { formula: `ROUND(F${rowNum}/G${rowNum}, 2)`, result: metrics.whr },
      ath.pushUps,
      ath.curlsUp,
      reps,
      ath.threeRmWeight,
      // Dynamic 1RM Formula: Column M is Weight, Column L is Reps
      { formula: `IF(L${rowNum}<=1, M${rowNum}, ROUND(M${rowNum}*(1+L${rowNum}/30), 1))`, result: metrics.estimatedOneRmAverage },
      metrics.cindyTotalReps,
      clinical.performanceProfile.find(p => p.key === 'metabolic')?.tierLabelFa || 'ثبت نشده',
      ath.limbLengthRight,
      ath.limbLengthLeft,
      ath.anteriorRight,
      ath.anteriorLeft,
      ath.posteromedialRight,
      ath.posteromedialLeft,
      ath.posterolateralRight,
      ath.posterolateralLeft,
      // Y-Balance Right Composite: ((AntR + PMR + PLR) / (3 * LimbR)) * 100
      { formula: `ROUND(((S${rowNum}+U${rowNum}+W${rowNum})/(3*Q${rowNum}))*100, 1)`, result: metrics.yBalanceRightComposite },
      // Y-Balance Left Composite: ((AntL + PML + PLL) / (3 * LimbL)) * 100
      { formula: `ROUND(((T${rowNum}+V${rowNum}+X${rowNum})/(3*R${rowNum}))*100, 1)`, result: metrics.yBalanceLeftComposite },
      // Anterior Asymmetry: ABS(AntR - AntL) -> ABS(S - T)
      { formula: `ROUND(ABS(S${rowNum}-T${rowNum}), 1)`, result: metrics.anteriorAsymmetry },
      clinical.screening.labelFa,
      ath.date,
      fms.finalScores.deepSquat,
      fms.finalScores.hurdleStep,
      fms.finalScores.inlineLunge,
      fms.finalScores.shoulderMobility,
      fms.finalScores.activeStraightLegRaise,
      fms.finalScores.trunkStabilityPushUp,
      fms.finalScores.rotaryStability,
      fms.total,
      fms.asymmetryCount,
      fms.hasPain ? 'بله' : 'خیر',
      fmsAnalysis.headline,
      fmsAnalysis.priorityMovement || ''
    ];

    rowsData.push(row);
  });

  const wsMain = wb.addWorksheet('ارزیابی آمادگی (Assessment)', {views: [{rightToLeft: true, state: 'frozen', ySplit: 1}]});
  wsMain.addRows(rowsData);

  // Set column widths for readability
  const mainWidths = [22, 14, 8, 14, 14, 16, 16, 14, 14, 16, 18, 16, 16, 18, 18, 16, 16, 16, 14, 14, 14, 14, 14, 14, 18, 18, 18, 22, 14, 18, 18, 18, 22, 28, 26, 20, 18, 20, 12, 34, 28];
  wsMain.columns = mainWidths.map(width => ({width}));
  wsMain.autoFilter = {from: 'A1', to: 'AO1'};
  wsMain.getRow(1).font = {bold: true, color: {argb: 'FFFFFFFF'}};
  wsMain.getRow(1).fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF172033'}};
  wsMain.getRow(1).alignment = {vertical: 'middle', horizontal: 'center', wrapText: true};
  wsMain.getRow(1).height = 34;

  // Sheet 2: Formula Guide & Standards (راهنمای فرمول‌ها و استانداردها)
  const guideHeaders = ['عنوان شاخص', 'فرمول ریاضی', 'فرمول اکسل (Google Sheets / Excel)', 'نحوه تفسیر و هنجارهای استاندارد'];
  const guideRows = [
    guideHeaders,
    [
      'شاخص توده بدنی (BMI)',
      'Weight (kg) / [Height (m)]²',
      '=Weight/((Height/100)^2)',
      '< 18.5: کم‌وزن | 18.5-24.9: طبیعی | 25-29.9: اضافه‌وزن | >= 30: چاقی'
    ],
    [
      'نسبت دور کمر به باسن (WHR)',
      'Waist (cm) / Hip (cm)',
      '=Waist/Hip',
      'آقایان: < 0.90 کم‌خطر، 0.90-0.95 متوسط، > 0.95 پرخطر | بانوان: < 0.80 کم‌خطر، 0.80-0.85 متوسط، > 0.85 پرخطر'
    ],
    [
      'تخمین ۱ تکرار بیشینه (1RM) پویا (NSCA / ExRx)',
      'Epley: W × (1 + R/30)  |  Brzycki: W / (1.0278 - 0.0278 × R)',
      '=IF(Reps<=1, Weight, ROUND(Weight*(1+Reps/30), 1))',
      'نسبت 1RM به وزن بدن بر اساس حرکت (پرس سینه، اسکوات، ددلیفت) و جنسیت در ۵ سطح مبتدی تا نخبه رده‌بندی می‌شود.'
    ],
    [
      'استقامت متابولیک — پروتکل Cindy (۲۰ دقیقه AMRAP)',
      'Total Reps = (Rounds × 30) + Extra Reps (AMRAP 20 min)',
      '=Rounds*30 + ExtraReps',
      'رده‌بندی سطح عملکردی Cindy: مبتدی / متوسط / خوب / حرفه‌ای (RX) بر اساس مجموع راندها و تکرارها.'
    ],
    [
      'تست تعادل ستاره‌ای / ایگرگ (Y-Balance — Plisky)',
      'Composite (%) = [(Anterior + Posteromedial + Posterolateral) / (3 × Limb Length)] × 100',
      '=((Ant+PM+PL)/(3*LimbLength))*100',
      'اختلاف قدامی > 4 cm یا Composite < 89%: وضعیت قرمز (ریسک بالا) | بین 89% تا 94%: زرد | ≥ 94%: سبز.'
    ],
    [
      'معماری گزارش بالینی و هنجاری (جایگزین نمره کل دلخواه)',
      'بخش ۱: غربالگری ریسک (FMS/Y-B) | بخش ۲: پروفایل عملکردی هنجاری (WHO/ACSM/NSCA/Cindy)',
      '—',
      'تفکیک کامل پرچم‌های ریسک آسیب از شاخص‌های عملکردی با ارجاعات علمی استاندارد.'
    ],
    [
      'غربالگری حرکتی FMS',
      'مجموع امتیاز نهایی ۷ الگو؛ در حرکات دوطرفه امتیاز پایین‌تر ثبت می‌شود',
      'امتیازهای ۰ تا ۳ به‌صورت ثبت‌شده از سامانه صادر می‌شوند',
      'اولویت تحلیل: درد/صفر، عدم‌تقارن همراه ۱، سایر امتیازهای ۱، عدم‌تقارن ۲ و ۳. عدد ۱۴ به‌تنهایی تشخیص آسیب نیست.'
    ]
  ];

  const wsGuide = wb.addWorksheet('راهنمای فرمول‌ها (Guide)', {views: [{rightToLeft: true, state: 'frozen', ySplit: 1}]});
  wsGuide.addRows(guideRows);
  wsGuide.columns = [30, 45, 35, 60].map(width => ({width}));
  wsGuide.getRow(1).font = {bold: true, color: {argb: 'FFFFFFFF'}};
  wsGuide.getRow(1).fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFFF6B00'}};
  wsGuide.eachRow(row => { row.alignment = {vertical: 'middle', horizontal: 'right', wrapText: true}; });

  // Generate file name with timestamp
  const fileName = `Fardin_Fitness_Assessment_${todayLocalIso()}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Generates CSV content string for quick download or copy
 */
export function generateCsvContent(athletes: AthleteData[]): string {
  const escapeCsvCell = (value: unknown): string => {
    const text = String(value ?? '');
    const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safeText.replace(/"/g, '""')}"`;
  };

  const headers = [
    'Name,Gender,Age,Height_cm,Weight_kg,Waist_cm,Hip_cm,BMI,WHR,PushUps,CurlUps,Strength_Reps,Strength_Weight_kg,Estimated_1RM_kg,Cindy_Total_Reps,Cindy_Performance_Tier,YB_Right_Comp_pct,YB_Left_Comp_pct,Ant_Asymmetry_cm,Screening_Risk_Status,Date,FMS_Deep_Squat,FMS_Hurdle_Step,FMS_Inline_Lunge,FMS_Shoulder_Mobility,FMS_ASLR,FMS_Trunk_Stability_Push_Up,FMS_Rotary_Stability,FMS_Total,FMS_Asymmetry_Count,FMS_Pain,FMS_Analysis,FMS_Priority_Pattern'
  ];

  const lines = athletes.map((ath) => {
    const m = calculateAllFitnessMetrics(ath);
    const clinical = buildThreeLayerReport(ath, m);
    const fms = clinical.screening.fms;
    const fmsAnalysis = analyzeFms(ath.fms);
    return [
      ath.name,
      ath.gender,
      ath.age,
      ath.height,
      ath.weight,
      ath.waist,
      ath.hip,
      m.bmi,
      m.whr,
      ath.pushUps,
      ath.curlsUp,
      ath.threeRmReps ?? 3,
      ath.threeRmWeight,
      m.estimatedOneRmAverage,
      m.cindyTotalReps,
      clinical.performanceProfile.find(p => p.key === 'metabolic')?.tierLabelFa || 'ثبت نشده',
      m.yBalanceRightComposite,
      m.yBalanceLeftComposite,
      m.anteriorAsymmetry,
      clinical.screening.labelFa,
      ath.date,
      fms.finalScores.deepSquat,
      fms.finalScores.hurdleStep,
      fms.finalScores.inlineLunge,
      fms.finalScores.shoulderMobility,
      fms.finalScores.activeStraightLegRaise,
      fms.finalScores.trunkStabilityPushUp,
      fms.finalScores.rotaryStability,
      fms.total,
      fms.asymmetryCount,
      fms.hasPain ? 'Yes' : 'No',
      fmsAnalysis.headline,
      fmsAnalysis.priorityMovement || ''
    ].map(escapeCsvCell).join(',');
  });

  return [headers, ...lines].join('\n');
}

/**
 * Downloads CSV file directly to user's computer
 */
export function downloadCsvFile(athletes: AthleteData[]) {
  const csvData = "\uFEFF" + generateCsvContent(athletes); // UTF-8 BOM for Persian Excel support
  const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Fitness_Assessment_Data_${todayLocalIso()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
