import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AthleteData, CalculatedMetrics } from '../types/fitness';
import { HealthAssessmentRecord } from '../types/parq';
import { fetchHealthAssessments } from '../lib/api';
import { analyzeFms } from '../utils/fms';
import { calculateAllFitnessMetrics } from '../utils/fitnessCalculations';
import { buildThreeLayerReport } from '../utils/normativeStandards';
import { formatPersianDate, toPersianDigits } from '../lib/formatFa';
import {
  FileText,
  Download,
  Printer,
  X,
  Share2,
  Copy,
  Check,
  Sparkles,
  HeartPulse,
  ClipboardCheck,
  Compass,
  Activity,
  Dumbbell,
  History,
  SlidersHorizontal,
  Layers,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import boxJavanLogo from '../assets/images/box_javan_logo_optimized.jpg';

export type PdfReportPreset = 'full' | 'parq' | 'fms' | 'ybalance' | 'biomechanics' | 'fitness' | 'periodic';
type ReportMode = 'full' | 'single' | 'custom';

export interface ReportSectionFlags {
  anthropometry: boolean;
  strength: boolean;
  endurance: boolean;
  cindy: boolean;
  imu: boolean;
  yBalance: boolean;
  fms: boolean;
  parq: boolean;
  periodic: boolean;
  coachNotes: boolean;
}

const ALL_TRUE: ReportSectionFlags = {
  anthropometry: true,
  strength: true,
  endurance: true,
  cindy: true,
  imu: true,
  yBalance: true,
  fms: true,
  parq: true,
  periodic: true,
  coachNotes: true,
};

const ALL_FALSE: ReportSectionFlags = {
  anthropometry: false,
  strength: false,
  endurance: false,
  cindy: false,
  imu: false,
  yBalance: false,
  fms: false,
  parq: false,
  periodic: false,
  coachNotes: false,
};

const SINGLE_PRESETS: Array<{
  id: Exclude<PdfReportPreset, 'full'>;
  label: string;
  reportTitle: string;
  reportSubtitle: string;
  sections: ReportSectionFlags;
}> = [
  {
    id: 'parq',
    label: 'غربالگری سلامت (PAR-Q+)',
    reportTitle: 'گزارش تخصصی غربالگری سلامت و ریسک‌سنجی (PAR-Q+)',
    reportSubtitle: 'بررسی سوابق پزشکی، پرسشنامه ۷ سوالی PAR-Q و سطح ریسک تمرین',
    sections: { ...ALL_FALSE, parq: true, coachNotes: true },
  },
  {
    id: 'fms',
    label: 'ارزیابی حرکتی (FMS)',
    reportTitle: 'گزارش تخصصی ارزیابی حرکتی عملکردی (FMS)',
    reportSubtitle: 'امتیاز هفت الگوی حرکتی پایه، تست‌های پاک‌سازی درد و تحلیل اصلاحی',
    sections: { ...ALL_FALSE, fms: true, coachNotes: true },
  },
  {
    id: 'ybalance',
    label: 'تست تعادل پویا (Y-Balance)',
    reportTitle: 'گزارش تخصصی تست تعادل پویا (Y-Balance)',
    reportSubtitle: 'امتیاز ترکیبی اندام چپ و راست، تقارن قدامی و پایش ریسک آسیب',
    sections: { ...ALL_FALSE, yBalance: true, coachNotes: true },
  },
  {
    id: 'biomechanics',
    label: 'شاخص‌های بیومکانیکی',
    reportTitle: 'گزارش تخصصی شاخص‌های بیومکانیکی (Gait Pro IMU)',
    reportSubtitle: 'ارتفاع پرش، زمان تماس با زمین (GCT)، RSI، تقارن گام و پایش ریکاوری',
    sections: { ...ALL_FALSE, imu: true, coachNotes: true },
  },
  {
    id: 'fitness',
    label: 'آمادگی جسمانی و عملکردی',
    reportTitle: 'گزارش تخصصی آمادگی جسمانی و عملکردی',
    reportSubtitle: 'ترکیب بدنی (WHO)، قدرت بیشینه (1RM نسبی)، استقامت عضلانی و توان هوازی / متابولیک (ACSM)',
    sections: { ...ALL_FALSE, anthropometry: true, strength: true, endurance: true, cindy: true, coachNotes: true },
  },
  {
    id: 'periodic',
    label: 'پایش دوره‌ای',
    reportTitle: 'گزارش تخصصی پایش دوره‌ای و روند پیشرفت',
    reportSubtitle: 'مقایسه زمانی ارزیابی‌های ثبت‌شده، 1RM، تعادل پویا و وضعیت غربالگری',
    sections: { ...ALL_FALSE, periodic: true, coachNotes: true },
  },
];

const CUSTOM_GROUPS: Array<{
  groupTitle: string;
  items: Array<{ key: keyof ReportSectionFlags; label: string }>;
}> = [
  {
    groupTitle: 'آمادگی جسمانی و عملکردی',
    items: [
      { key: 'anthropometry', label: 'ترکیب بدنی (BMI / WHR — WHO)' },
      { key: 'strength', label: 'قدرت بیشینه (1RM نسبی — NSCA/ExRx)' },
      { key: 'endurance', label: 'استقامت عضلانی (شنا و درازنشست — ACSM)' },
      { key: 'cindy', label: 'توان هوازی / متابولیک (پروتکل Cindy — ACSM)' },
    ],
  },
  {
    groupTitle: 'حرکتی، تعادل و بیومکانیک',
    items: [
      { key: 'fms', label: 'ارزیابی حرکتی (FMS)' },
      { key: 'yBalance', label: 'تعادل پویا (Y-Balance)' },
      { key: 'imu', label: 'بیومکانیک سنسور Gait Pro و ریکاوری' },
    ],
  },
  {
    groupTitle: 'سلامت، روند و ملاحظات',
    items: [
      { key: 'parq', label: 'غربالگری سلامت (PAR-Q+)' },
      { key: 'periodic', label: 'پایش دوره‌ای و روند پیشرفت' },
      { key: 'coachNotes', label: 'توصیه‌ها و یادداشت مربی' },
    ],
  },
];

interface StudentPdfReportModalProps {
  athlete: AthleteData;
  metrics: CalculatedMetrics;
  initialPreset?: PdfReportPreset;
  onClose: () => void;
}

export const StudentPdfReportModal: React.FC<StudentPdfReportModalProps> = ({
  athlete,
  metrics,
  initialPreset = 'full',
  onClose,
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<ReportMode>(initialPreset === 'full' ? 'full' : 'single');
  const [singlePreset, setSinglePreset] = useState<Exclude<PdfReportPreset, 'full'>>(
    initialPreset === 'full' ? 'fitness' : initialPreset
  );
  const [customSections, setCustomSections] = useState<ReportSectionFlags>({ ...ALL_TRUE });

  const [coachName, setCoachName] = useState('مربی ارشد آمادگی جسمانی');
  const [academyName, setAcademyName] = useState('باکس جوان — مرکز تخصصی ارزیابی آمادگی جسمانی');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [latestParq, setLatestParq] = useState<HealthAssessmentRecord | null>(null);

  const reportDateFa = formatPersianDate(athlete.date);
  const issuedAtFa = formatPersianDate();

  useEffect(() => {
    let active = true;
    fetchHealthAssessments({ athleteId: athlete.id })
      .then(res => {
        if (active && res.items.length > 0) setLatestParq(res.items[0]);
      })
      .catch(() => {
        // Optional data; silently ignore if no PAR-Q records exist
      });
    return () => {
      active = false;
    };
  }, [athlete.id]);

  const clinical = useMemo(() => buildThreeLayerReport(athlete, metrics), [athlete, metrics]);
  const fmsResult = clinical.screening.fms;
  const fmsAnalysis = useMemo(() => analyzeFms(athlete.fms || {}), [athlete.fms]);

  const activeSections: ReportSectionFlags = useMemo(() => {
    if (mode === 'full') return ALL_TRUE;
    if (mode === 'single') {
      const presetObj = SINGLE_PRESETS.find(p => p.id === singlePreset) || SINGLE_PRESETS[0];
      return presetObj.sections;
    }
    return customSections;
  }, [mode, singlePreset, customSections]);

  const selectedCount = useMemo(
    () => Object.values(activeSections).filter(Boolean).length,
    [activeSections]
  );

  const dynamicHeader = useMemo(() => {
    if (mode === 'full') {
      return {
        title: 'کارنامه جامع ارزیابی آمادگی جسمانی و سلامت',
        subtitle: 'تحلیل کامل ترکیب بدنی، عملکرد ورزشی، بیومکانیک، غربالگری حرکتی و سلامت',
      };
    }
    if (mode === 'single') {
      const presetObj = SINGLE_PRESETS.find(p => p.id === singlePreset);
      if (presetObj) return { title: presetObj.reportTitle, subtitle: presetObj.reportSubtitle };
    }
    return {
      title: 'کارنامه انتخابی ارزیابی ورزشکار',
      subtitle: `گزارش سفارشی شامل ${toPersianDigits(selectedCount)} بخش انتخاب‌شده توسط مربی`,
    };
  }, [mode, singlePreset, selectedCount]);

  const defaultRecommendations = [
    metrics.bmi > 25
      ? '• تمرکز بر تمرینات ترکیبی هوازی-مقاومتی و تنظیم برنامه تغذیه جهت بهینه‌سازی ترکیب بدنی.'
      : '• ترکیب بدنی در محدوده مطلوب است؛ حفظ الگوی تغذیه و تمرینات قدرتی پیشنهاد می‌شود.',
    metrics.cindyTotalReps > 0
      ? `• رکورد استقامت متابولیک (Cindy) برابر ${metrics.cindyRoundsDisplay} (${metrics.cindyTotalReps} تکرار خام).`
      : '• ثبت پروتکل استقامت متابولیک (Cindy) در جلسه آتی توصیه می‌شود.',
    metrics.hasAnteriorAsymmetryRisk || metrics.imuHasAsymmetryRisk
      ? '• تمرینات اصلاحی یک‌طرفه برای کاهش عدم تقارن اندام و پیشگیری از آسیب در اولویت قرار گیرد.'
      : '• تقارن اندام در وضعیت متعادل و ایمن ارزیابی شد.',
  ];

  const [coachNotes, setCoachNotes] = useState<string>(
    athlete.notes || defaultRecommendations.join('\n')
  );

  const toggleCustom = (key: keyof ReportSectionFlags) => {
    setCustomSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Visibility helpers (never render empty/unrecorded sections unless explicitly checked with fallback notice in single mode)
  const fmsCompletedCount = useMemo(
    () => Object.values(fmsResult.finalScores).filter(v => v !== null).length,
    [fmsResult]
  );
  const hasFmsData = fmsCompletedCount > 0;
  const hasPeriodicData = (athlete.history || []).length > 0;
  const hasRecoveryData = Boolean(
    athlete.recovery?.hrvMs ||
      athlete.recovery?.restingHeartRate ||
      athlete.recovery?.sleepScore ||
      athlete.recovery?.fatigueIndex ||
      athlete.recovery?.acwr
  );
  const hasImuOrRecovery = metrics.imuHasData || hasRecoveryData;

  const showAnthropometry = activeSections.anthropometry && !athlete.ignoredTests?.bodyComposition && athlete.height > 0 && athlete.weight > 0;
  const showStrength = activeSections.strength && !athlete.ignoredTests?.strength && athlete.threeRmWeight > 0;
  const showEndurance = activeSections.endurance && ((!athlete.ignoredTests?.pushUps && athlete.pushUps > 0) || (!athlete.ignoredTests?.curlsUp && athlete.curlsUp > 0));
  const showCindy = activeSections.cindy && !athlete.ignoredTests?.cindy && metrics.cindyTotalReps > 0;
  const showImu = activeSections.imu && (hasImuOrRecovery || mode === 'single');
  const showYBalance = activeSections.yBalance && !athlete.ignoredTests?.yBalance && (athlete.anteriorRight > 0 || athlete.anteriorLeft > 0);
  const showFms = activeSections.fms && (hasFmsData || mode === 'single');
  const showParq = activeSections.parq && (Boolean(latestParq) || mode === 'single');
  const showPeriodic = activeSections.periodic && (hasPeriodicData || mode === 'single');
  const showCoachNotes = activeSections.coachNotes && Boolean(coachNotes.trim());

  const createPdfBlob = async (): Promise<{ blob: Blob; fileName: string } | null> => {
    if (!reportRef.current) return null;
    const [html2canvasModule, jsPdfModule] = await Promise.all([
      import('html2canvas-pro'),
      import('jspdf'),
    ]);
    const html2canvas = html2canvasModule.default;
    const jsPDF = jsPdfModule.default || jsPdfModule.jsPDF;

    await document.fonts.ready;
    const canvas = await html2canvas(reportRef.current, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      windowWidth: 850,
      onclone: (clonedDoc) => {
        const el = clonedDoc.getElementById('printable-student-report');
        if (el) {
          el.style.width = '780px';
          el.style.maxWidth = '780px';
          el.style.minWidth = '780px';
          el.style.padding = '24px 32px';
          el.style.margin = '0 auto';
          el.style.boxSizing = 'border-box';
          el.style.display = 'block';
        }
      },
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;
    while (heightLeft > 1) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    const safeName = (athlete.name || 'athlete').replace(/\s+/g, '-');
    const suffix = mode === 'single' ? singlePreset : mode;
    return { blob: pdf.output('blob'), fileName: `report-${safeName}-${suffix}.pdf` };
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    setStatusMessage('در حال ساخت فایل PDF با کیفیت چاپ A4...');
    try {
      const res = await createPdfBlob();
      if (!res) return;
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.alert('ساخت فایل PDF ناموفق بود؛ می‌توانید از دکمه چاپ / ذخیره مرورگر استفاده کنید.');
    } finally {
      setIsGeneratingPdf(false);
      setStatusMessage(null);
    }
  };

  const handleShareMobile = async () => {
    setIsGeneratingPdf(true);
    setStatusMessage('در حال آماده‌سازی فایل جهت اشتراک‌گذاری...');
    try {
      const res = await createPdfBlob();
      if (!res) return;
      const file = new File([res.blob], res.fileName, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: dynamicHeader.title, files: [file] });
      } else {
        const url = URL.createObjectURL(res.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = res.fileName;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch {
      // user cancelled share
    } finally {
      setIsGeneratingPdf(false);
      setStatusMessage(null);
    }
  };

  const handleCopySummary = () => {
    const lines = [
      `${dynamicHeader.title}`,
      `ورزشکار: ${athlete.name || 'بدون نام'} (${athlete.gender === 'male' ? 'آقا' : 'خانم'}، ${athlete.age} سال · رده ACSM ${clinical.ageGroup})`,
      `تاریخ ارزیابی: ${reportDateFa}`,
      `وضعیت غربالگری ریسک آسیب (FMS/Y-Balance): ${clinical.screening.labelFa}`,
    ];
    if (showAnthropometry) lines.push(`ترکیب بدنی (WHO): BMI ${metrics.bmi} | WHR ${metrics.whr}`);
    if (showStrength) lines.push(`قدرت بیشینه (NSCA/ExRx): ${athlete.threeRmWeight} kg × ${athlete.threeRmReps ?? 3} تکرار (1RM تخمینی: ${metrics.estimatedOneRmAverage} kg)`);
    if (showCindy) lines.push(`استقامت متابولیک (Cindy): ${metrics.cindyRoundsDisplay} (${metrics.cindyTotalReps} تکرار خام · سطح: ${clinical.performanceProfile.find(p => p.key === 'metabolic')?.tierLabelFa || 'ثبت نشده'})`);
    if (showImu && metrics.imuHasData) lines.push(`سنسور Gait Pro: RSI ${athlete.imu?.rsi || 0} | اختلاف تقارن ${metrics.imuSymmetryDiff}%`);
    if (showYBalance) lines.push(`تعادل Y-Balance (Plisky): میانگین ${metrics.yBalanceAverageComposite}% | اختلاف قدامی ${metrics.anteriorAsymmetry} cm`);
    if (showFms && hasFmsData) lines.push(`ارزیابی حرکتی FMS (Cook): ${fmsResult.total ?? '--'}/21 (${fmsResult.statusLabel})`);
    if (showParq && latestParq) lines.push(`غربالگری PAR-Q+: سطح ریسک ${latestParq.riskLevel} (${latestParq.trackingCode || '-'})`);
    if (showCoachNotes) lines.push(`توصیه‌های مربی:\n${coachNotes}`);

    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl w-[calc(100%-1.5rem)] sm:w-full max-w-5xl max-h-[90dvh] flex flex-col shadow-2xl border border-[#E2E8F0] overflow-hidden print:max-h-none print:shadow-none print:border-none print:w-full">

        {/* Top Modal Controls (Hidden in Print) */}
        <div className="px-4 sm:px-6 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#1E40AF] text-white flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#0F172A]">سازنده کارنامه ماژولار PDF</h3>
                <p className="text-[11px] text-[#475569]">{toPersianDigits(selectedCount)} بخش فعال برای چاپ A4</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="sm:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button type="button" onClick={handleShareMobile} disabled={isGeneratingPdf} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:bg-slate-50 cursor-pointer">
              <Share2 className="w-3.5 h-3.5 text-[#1E40AF]" />
              <span>اشتراک‌گذاری</span>
            </button>
            <button type="button" onClick={handleCopySummary} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:bg-slate-50 cursor-pointer">
              {copiedText ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5 text-[#475569]" />}
              <span>{copiedText ? 'کپی شد' : 'کپی خلاصه'}</span>
            </button>
            <button type="button" onClick={() => window.print()} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:bg-slate-50 cursor-pointer">
              <Printer className="w-3.5 h-3.5 text-[#475569]" />
              <span>چاپ / PDF</span>
            </button>
            <button type="button" onClick={handleDownloadPdf} disabled={isGeneratingPdf} className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold text-[#0F172A] bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] rounded-lg cursor-pointer disabled:opacity-50">
              <Download className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? 'در حال ساخت...' : 'دانلود PDF'}</span>
            </button>
            <button type="button" onClick={onClose} className="hidden sm:block p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="bg-[#1E40AF] text-white px-4 py-1.5 text-xs font-bold text-center flex items-center justify-center gap-2 print:hidden">
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Mode & Section Configurator Bar (Hidden in Print) */}
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-[#E2E8F0] space-y-3 shrink-0 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* 3 Report Modes */}
            <div className="inline-flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0]">
              {([
                ['full', 'گزارش جامع', Layers],
                ['single', 'گزارش تک‌ارزیابی', FileText],
                ['custom', 'گزارش انتخابی', SlidersHorizontal],
              ] as const).map(([m, label, Icon]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    mode === m ? 'bg-[#1E40AF] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Coach / Academy quick edit */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={coachName}
                onChange={e => setCoachName(e.target.value)}
                placeholder="نام مربی"
                className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs w-40"
              />
              <input
                type="text"
                value={academyName}
                onChange={e => setAcademyName(e.target.value)}
                placeholder="نام باشگاه"
                className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs w-52"
              />
            </div>
          </div>

          {/* Single Assessment Quick Preset Pills */}
          {mode === 'single' && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {SINGLE_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSinglePreset(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    singlePreset === p.id
                      ? 'bg-[#F59E0B] text-[#0F172A] border-[#D97706]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* Custom Builder Grouped Checklist */}
          {mode === 'custom' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              {CUSTOM_GROUPS.map(group => (
                <div key={group.groupTitle} className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                  <div className="text-[11px] font-bold text-[#1E40AF]">{group.groupTitle}</div>
                  <div className="space-y-1">
                    {group.items.map(item => (
                      <label key={item.key} className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customSections[item.key]}
                          onChange={() => toggleCustom(item.key)}
                          className="accent-[#1E40AF] cursor-pointer"
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Printable Report Area */}
        <div className="flex-1 overflow-y-auto bg-[#F8FAFC] p-3 sm:p-6 print:p-0 print:bg-white">
          <div
            id="printable-student-report"
            ref={reportRef}
            className="max-w-[780px] mx-auto bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm print:border-none print:shadow-none print:rounded-none"
            dir="rtl"
          >
            {/* Dynamic Report Header */}
            <div className="flex items-center justify-between gap-4 border-b-2 border-[#0F172A] pb-4 break-inside-avoid">
              <div className="flex items-center gap-3">
                <img src={boxJavanLogo} alt="لوگوی باشگاه" className="w-12 h-12 rounded-xl object-contain border border-[#E2E8F0] p-1 bg-white" />
                <div>
                  <div className="text-[11px] font-bold text-[#1E40AF]">{academyName}</div>
                  <h1 className="text-base sm:text-lg font-extrabold text-[#0F172A] mt-0.5">{dynamicHeader.title}</h1>
                  <p className="text-[11px] text-[#475569]">{dynamicHeader.subtitle}</p>
                </div>
              </div>
              <div className="text-left text-[11px] text-[#475569] space-y-0.5 shrink-0">
                <div>تاریخ ارزیابی: <strong className="text-[#0F172A]">{reportDateFa}</strong></div>
                <div>تاریخ صدور: <strong className="text-[#0F172A]">{issuedAtFa}</strong></div>
              </div>
            </div>

            {/* Athlete Identity & Ink-Efficient Clinical Readiness Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 break-inside-avoid">
              <div className="sm:col-span-8 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#E2E8F0] text-[#1E40AF] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div className="text-xs space-y-0.5">
                  <div className="text-sm font-black text-[#0F172A]">{athlete.name || 'ورزشکار'}</div>
                  <div className="text-[#64748B]">
                    جنسیت: <strong className="text-[#0F172A]">{athlete.gender === 'male' ? 'آقا' : 'خانم'}</strong> · سن:{' '}
                    <strong className="ltr-metric text-[#0F172A]">{athlete.age}</strong> سال
                    {athlete.sportRole ? ` · رشته: ${athlete.sportRole}` : ''}
                  </div>
                  <div className="text-[11px] text-[#64748B]">مربی ارزیاب: <strong className="text-[#0F172A]">{coachName}</strong></div>
                </div>
              </div>
              <div className="sm:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-3 flex flex-col justify-center items-center text-center space-y-1.5">
                <span className="text-[10px] font-semibold text-[#64748B]">وضعیت غربالگری ریسک آسیب</span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-extrabold ${
                    clinical.screening.status === 'red'
                      ? 'bg-[#FEF2F2] text-[#DC2626] border-rose-200'
                      : clinical.screening.status === 'yellow'
                        ? 'bg-[#FFFBEB] text-[#D97706] border-amber-200'
                        : 'bg-[#ECFDF5] text-[#059669] border-emerald-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      clinical.screening.status === 'red'
                        ? 'bg-[#DC2626]'
                        : clinical.screening.status === 'yellow'
                          ? 'bg-[#D97706]'
                          : 'bg-[#059669]'
                    }`}
                  />
                  <span>{clinical.screening.labelFa}</span>
                </span>
                <span className="text-[9px] text-[#64748B]">{clinical.screening.citation}</span>
              </div>
            </div>

            {/* Module 1: Anthropometry */}
            {showAnthropometry && (() => {
              const bodyStd = clinical.performanceProfile.find(p => p.key === 'bodyComposition');
              return (
                <section className="border border-[#E2E8F0] rounded-xl p-4 space-y-3 break-inside-avoid">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#1E40AF] border-b border-[#E2E8F0] pb-2">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      <span>ترکیب بدنی و آنتروپومتری (BMI / WHR)</span>
                    </div>
                    <span className="text-[10px] font-medium text-[#64748B]">{bodyStd?.citation || 'مرجع: WHO / ACSM'}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">قد / وزن</div>
                      <div className="ltr-metric font-bold text-[#0F172A] mt-0.5">{athlete.height} cm / {athlete.weight} kg</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">شاخص BMI</div>
                      <div className="ltr-metric font-bold text-[#0F172A] mt-0.5">{metrics.bmi} kg/m²</div>
                      <div className="text-[10px] text-[#475569]">{metrics.bmiCategoryLabelFa}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">نسبت WHR</div>
                      <div className="ltr-metric font-bold text-[#0F172A] mt-0.5">{metrics.whr}</div>
                      <div className="text-[10px] text-[#475569]">{bodyStd?.secondaryDisplay || metrics.whrCategoryLabelFa}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">رده هنجاری (WHO)</div>
                      <div className="font-bold text-[#1E40AF] mt-0.5">{bodyStd?.tierLabelFa || 'ثبت نشده'}</div>
                    </div>
                  </div>
                </section>
              );
            })()}

            {/* Module 2: Strength + Endurance + Aerobic/Metabolic */}
            {(showStrength || showEndurance || showCindy) && (() => {
              const strStd = clinical.performanceProfile.find(p => p.key === 'strength');
              const endStd = clinical.performanceProfile.find(p => p.key === 'endurance');
              const metStd = clinical.performanceProfile.find(p => p.key === 'metabolic');
              return (
                <section className="border border-[#E2E8F0] rounded-xl p-4 space-y-3 break-inside-avoid">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#1E40AF] border-b border-[#E2E8F0] pb-2">
                    <div className="flex items-center gap-2">
                      <Dumbbell className="w-4 h-4" />
                      <span>پروفایل عملکردی: قدرت بیشینه، استقامت و توان هوازی / متابولیک</span>
                    </div>
                    <span className="text-[10px] font-medium text-[#64748B]">ACSM {clinical.ageGroup} · NSCA / ExRx</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    {showStrength && (
                      <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-[#475569]">قدرت بیشینه ({athlete.threeRmExercise})</span>
                          <span className="text-[9px] font-bold text-[#1E40AF]">{strStd?.tierLabelFa}</span>
                        </div>
                        <div className="ltr-metric text-base font-black text-[#0F172A]">1RM: {metrics.estimatedOneRmAverage} kg</div>
                        <div className="text-[10px] text-[#475569]">رکورد: <span className="ltr-metric">{athlete.threeRmWeight} kg × {athlete.threeRmReps ?? 3}</span> · نسبت: <span className="ltr-metric">{metrics.strengthToWeightRatio}x</span></div>
                        <div className="text-[9px] text-[#64748B]">{strStd?.citation}</div>
                      </div>
                    )}
                    {showEndurance && (
                      <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-[#475569]">استقامت عضلانی</span>
                          <span className="text-[9px] font-bold text-[#1E40AF]">{endStd?.tierLabelFa}</span>
                        </div>
                        <div className="text-xs font-bold text-[#0F172A]">
                          شنا: <span className="ltr-metric">{athlete.pushUps}</span> | درازنشست: <span className="ltr-metric">{athlete.curlsUp}</span>
                        </div>
                        <div className="text-[10px] text-[#475569]">{endStd?.secondaryDisplay}</div>
                        <div className="text-[9px] text-[#64748B]">{endStd?.citation}</div>
                      </div>
                    )}
                    {showCindy && (
                      <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-[#475569]">استقامت متابولیک (Cindy)</span>
                          <span className="text-[9px] font-bold text-[#1E40AF]">{metStd?.tierLabelFa}</span>
                        </div>
                        <div className="text-sm font-black text-[#1E40AF]"><span className="ltr-metric">{metrics.cindyTotalReps}</span> تکرار</div>
                        <div className="text-[10px] text-[#475569]">راند کامل: {metrics.cindyRoundsDisplay}</div>
                        <div className="text-[9px] text-[#64748B]">{metStd?.citation}</div>
                      </div>
                    )}
                  </div>
                </section>
              );
            })()}

            {/* Module 3: Gait Pro IMU & Recovery */}
            {showImu && (
              <section className="border border-[#E2E8F0] rounded-xl p-4 space-y-3 break-inside-avoid">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E40AF]">
                    <Activity className="w-4 h-4" />
                    <span>شاخص‌های بیومکانیکی سنسور IMU (Gait Pro) و پایش ریکاوری</span>
                  </div>
                  {metrics.imuHasData && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${metrics.imuHasAsymmetryRisk ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                      {metrics.imuRatingLabelFa}
                    </span>
                  )}
                </div>
                {hasImuOrRecovery ? (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">ارتفاع پرش</div>
                      <div className="ltr-metric font-bold mt-0.5">{athlete.imu?.jumpHeightCm || 0} cm</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">زمان تماس GCT</div>
                      <div className="ltr-metric font-bold mt-0.5">{athlete.imu?.gctMs || 0} ms</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">شاخص RSI</div>
                      <div className="ltr-metric font-bold mt-0.5">{athlete.imu?.rsi || 0}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">تقارن چپ / راست</div>
                      <div className="ltr-metric font-bold mt-0.5">{athlete.imu?.gaitSymmetryLeft ?? 50}% / {(100 - (athlete.imu?.gaitSymmetryLeft ?? 50)).toFixed(1)}%</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#475569]">HRV / ACWR</div>
                      <div className="ltr-metric font-bold mt-0.5">{athlete.recovery?.hrvMs || '-'} ms / {athlete.recovery?.acwr || '-'}</div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#475569]">داده‌ای برای سنسور Gait Pro یا شاخص‌های ریکاوری این ورزشکار ثبت نشده است.</p>
                )}
              </section>
            )}

            {/* Module 4: Y-Balance */}
            {showYBalance && (
              <section className="border border-[#E2E8F0] rounded-xl p-4 space-y-3 break-inside-avoid">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E40AF]">
                    <Compass className="w-4 h-4" />
                    <span>تست تعادل پویا و تقارن عملکردی (Y-Balance)</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${metrics.hasAnteriorAsymmetryRisk ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                    {metrics.hasAnteriorAsymmetryRisk ? 'هشدار عدم تقارن (> 4 cm)' : 'تقارن ایمن'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#475569]">کامپوزیت راست</div>
                    <div className="ltr-metric font-bold text-[#0F172A] mt-0.5">{metrics.yBalanceRightComposite}%</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#475569]">کامپوزیت چپ</div>
                    <div className="ltr-metric font-bold text-[#0F172A] mt-0.5">{metrics.yBalanceLeftComposite}%</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#475569]">اختلاف قدامی</div>
                    <div className="ltr-metric font-bold text-[#0F172A] mt-0.5">{metrics.anteriorAsymmetry} cm</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#64748B]">امتیاز تعادل پویا</div>
                    <div className="ltr-metric font-bold text-[#1E40AF] mt-0.5">{metrics.yBalanceScore} / 100</div>
                  </div>
                </div>
                {/* Clinical Centerline Balance Bar in PDF */}
                <div className="pt-2 space-y-1">
                  <div className="flex justify-between text-[10px] text-[#64748B]">
                    <span>شاخص تعادل مرکزی (قدامی)</span>
                    <span className={`ltr-metric font-bold ${metrics.hasAnteriorAsymmetryRisk ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>
                      Δ {metrics.anteriorAsymmetry} cm
                    </span>
                  </div>
                  <div className="relative w-full h-1.5 bg-[#F1F5F9] rounded-full" dir="ltr">
                    <span className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 h-3 w-[1.5px] bg-[#94A3B8]" />
                    <div
                      className={`absolute top-0 h-full rounded-full ${metrics.hasAnteriorAsymmetryRisk ? 'bg-[#DC2626]' : 'bg-[#1E40AF]'}`}
                      style={
                        athlete.anteriorRight >= athlete.anteriorLeft
                          ? { left: '50%', width: `${Math.min(50, (metrics.anteriorAsymmetry / 8) * 50)}%` }
                          : { right: '50%', width: `${Math.min(50, (metrics.anteriorAsymmetry / 8) * 50)}%` }
                      }
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Module 5: FMS */}
            {showFms && (
              <section className="border border-[#E2E8F0] rounded-xl p-4 space-y-3 break-inside-avoid">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E40AF]">
                    <ClipboardCheck className="w-4 h-4" />
                    <span>ارزیابی حرکتی عملکردی (FMS)</span>
                  </div>
                  <span className="ltr-metric text-xs font-black text-[#0F172A]">
                    {fmsResult.total === null ? '--' : fmsResult.total} / 21
                  </span>
                </div>
                {hasFmsData ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex flex-wrap gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] font-bold">وضعیت: {fmsResult.statusLabel}</span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">تکمیل‌شده: <strong className="ltr-metric">{fmsCompletedCount}/7</strong></span>
                      {fmsResult.hasPain && <span className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold">گزارش درد فعال</span>}
                    </div>
                    <p className="text-[#475569] leading-6">{fmsAnalysis.summary}</p>
                  </div>
                ) : (
                  <p className="text-xs text-[#475569]">آزمون FMS برای این ورزشکار هنوز ثبت نشده است.</p>
                )}
              </section>
            )}

            {/* Module 6: PAR-Q+ Health Screening */}
            {showParq && (
              <section className="border border-[#E2E8F0] rounded-xl p-4 space-y-3 break-inside-avoid">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E40AF]">
                    <HeartPulse className="w-4 h-4" />
                    <span>غربالگری سلامت و ریسک‌سنجی (PAR-Q+)</span>
                  </div>
                  {latestParq && (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      latestParq.riskLevel === 'RED'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : latestParq.riskLevel === 'YELLOW'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {latestParq.riskLevel === 'RED' ? <ShieldAlert className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                      <span>{latestParq.riskLevel === 'RED' ? 'پرخطر (قرمز)' : latestParq.riskLevel === 'YELLOW' ? 'احتیاط (زرد)' : 'کم‌خطر (سبز)'}</span>
                    </span>
                  )}
                </div>
                {latestParq ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex flex-wrap gap-3 text-[#475569]">
                      <span>کد رهگیری: <strong className="ltr-metric text-[#0F172A]">{latestParq.trackingCode}</strong></span>
                      <span>پاسخ مثبت PAR-Q: <strong className="ltr-metric text-[#0F172A]">{latestParq.riskResult?.positiveParqCount ?? 0}</strong></span>
                    </div>
                    {latestParq.riskResult?.recommendation && (
                      <p className="text-[#0F172A] leading-6 bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">{latestParq.riskResult.recommendation}</p>
                    )}
                    {latestParq.review?.trainerNotes && (
                      <p className="text-[#475569]"><strong>نظر مربی:</strong> {latestParq.review.trainerNotes}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#475569]">پرونده غربالگری PAR-Q متصل به این ورزشکار یافت نشد.</p>
                )}
              </section>
            )}

            {/* Module 7: Periodic History */}
            {showPeriodic && (
              <section className="border border-[#E2E8F0] rounded-xl p-4 space-y-3 break-inside-avoid">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E40AF] border-b border-[#E2E8F0] pb-2">
                  <History className="w-4 h-4" />
                  <span>پایش دوره‌ای و روند پیشرفت</span>
                </div>
                {hasPeriodicData ? (
                  <div className="w-full overflow-x-auto -mx-1 px-1">
                    <table className="w-full min-w-[540px] text-right text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] text-[11px]">
                          <th className="py-2 px-2">دوره</th>
                          <th className="py-2 px-2">تاریخ</th>
                          <th className="py-2 px-2">وزن</th>
                          <th className="py-2 px-2">1RM تخمینی</th>
                          <th className="py-2 px-2">تعادل Y-B</th>
                          <th className="py-2 px-2">وضعیت غربالگری</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {(athlete.history || []).map(h => {
                          const snapAthlete = { ...athlete, ...h };
                          const snap = calculateAllFitnessMetrics(snapAthlete);
                          const snapClinical = buildThreeLayerReport(snapAthlete, snap);
                          return (
                            <tr key={h.id}>
                              <td className="py-2 px-2 font-semibold">{h.sessionTitle}</td>
                              <td className="py-2 px-2 text-[#475569]">{formatPersianDate(h.date)}</td>
                              <td className="py-2 px-2"><span className="ltr-metric">{h.weight} kg</span></td>
                              <td className="py-2 px-2"><span className="ltr-metric">{snap.estimatedOneRmAverage} kg</span></td>
                              <td className="py-2 px-2"><span className="ltr-metric">{snap.yBalanceAverageComposite}%</span></td>
                              <td className="py-2 px-2 font-bold text-[11px]">{snapClinical.screening.labelFa}</td>
                            </tr>
                          );
                        })}
                        <tr className="bg-blue-50/50 font-bold">
                          <td className="py-2 px-2 text-[#1E40AF]">ارزیابی فعلی</td>
                          <td className="py-2 px-2">{reportDateFa}</td>
                          <td className="py-2 px-2"><span className="ltr-metric">{athlete.weight} kg</span></td>
                          <td className="py-2 px-2"><span className="ltr-metric">{metrics.estimatedOneRmAverage} kg</span></td>
                          <td className="py-2 px-2"><span className="ltr-metric">{metrics.yBalanceAverageComposite}%</span></td>
                          <td className="py-2 px-2 text-[11px] text-[#1E40AF]">{clinical.screening.labelFa}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-[#475569]">هنوز دوره قبلی برای مقایسه ثبت نشده است.</p>
                )}
              </section>
            )}

            {/* Module 8: Coach Notes */}
            {showCoachNotes && (
              <section className="border border-[#E2E8F0] rounded-xl p-4 space-y-2 break-inside-avoid">
                <div className="text-xs font-extrabold text-[#0F172A]">توصیه‌ها و ملاحظات مربی</div>
                <textarea
                  rows={3}
                  value={coachNotes}
                  onChange={e => setCoachNotes(e.target.value)}
                  className="w-full text-xs leading-6 text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-2.5 print:border-none print:bg-white print:p-0 resize-none"
                />
              </section>
            )}

            {/* Signature Footer */}
            <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#475569] break-inside-avoid">
              <div>امضا و مهر مربی ارزیاب: <strong className="text-[#0F172A]">{coachName}</strong></div>
              <div>تولیدشده توسط سامانه تخصصی باکس جوان</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
