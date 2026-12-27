import React, { useState, useEffect, useRef } from 'react';
import DatePicker, { DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import gregorian_en from 'react-date-object/locales/gregorian_en';
import { AthleteData, CalculatedMetrics } from '../types/fitness';
import { buildThreeLayerReport, NormativeTier } from '../utils/normativeStandards';
import { formatPersianDate, toPersianDigits } from '../lib/formatFa';
import type { PdfReportPreset } from './StudentPdfReportModal';
import {
  User,
  Activity,
  Dumbbell,
  FileText,
  Heart,
  Scale,
  Info,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  Check,
  CheckCircle2,
  AlertTriangle,
  Edit3,
  RefreshCw,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Timer,
  Plus,
  Minus,
  Award,
} from 'lucide-react';

interface AssessmentFormProps {
  athlete: AthleteData;
  metrics: CalculatedMetrics;
  onChange: (updated: Partial<AthleteData>) => void;
  onInspectFormula: (formulaName: string) => void;
  onExportPdf?: (preset: PdfReportPreset) => void;
  onSaveAndSync?: () => Promise<boolean>;
}

type StepKey = 'demographics' | 'endurance' | 'strength' | 'cardio' | 'balance' | 'summary';

// Helper: Web Audio API Beep Generator (pure standard browser API, no external audio files needed)
function playTone(freq = 880, duration = 0.08, volume = 0.25) {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore audio permission restrictions before first user gesture
  }
}

export const AssessmentForm: React.FC<AssessmentFormProps> = ({
  athlete,
  metrics,
  onChange,
  onInspectFormula,
  onExportPdf,
  onSaveAndSync,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isSummarySheetOpen, setIsSummarySheetOpen] = useState(false);
  const [isSubmittingFinal, setIsSubmittingFinal] = useState(false);
  const [lastFinalSynced, setLastFinalSynced] = useState<boolean | null>(null);

  // Reset summary sheet view when switching to another athlete
  useEffect(() => {
    setIsSummarySheetOpen(false);
    setLastFinalSynced(null);
  }, [athlete.id]);

  // --- Plank Stopwatch State ---
  const [plankTimerActive, setPlankTimerActive] = useState(false);
  const [plankElapsedSeconds, setPlankElapsedSeconds] = useState(0);
  const plankTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (plankTimerActive) {
      plankTimerRef.current = window.setInterval(() => {
        setPlankElapsedSeconds(s => s + 1);
      }, 1000);
    } else if (plankTimerRef.current) {
      clearInterval(plankTimerRef.current);
    }
    return () => {
      if (plankTimerRef.current) clearInterval(plankTimerRef.current);
    };
  }, [plankTimerActive]);

  const handleApplyPlankTimer = () => {
    onChange({ plankSeconds: plankElapsedSeconds });
    setPlankTimerActive(false);
    playTone(1046, 0.15, 0.3); // High affirmative chime
  };

  const handleResetPlankTimer = () => {
    setPlankTimerActive(false);
    setPlankElapsedSeconds(0);
  };

  // --- YMCA Step Test Metronome State ---
  const [metronomeActive, setMetronomeActive] = useState(false);
  const metronomeRef = useRef<number | null>(null);
  const metronomeBpm = athlete.gender === 'male' ? 96 : 88; // 96 bpm for men, 88 bpm for women

  useEffect(() => {
    if (metronomeActive) {
      const intervalMs = (60 / metronomeBpm) * 1000;
      let count = 0;
      metronomeRef.current = window.setInterval(() => {
        // High pitch on first beat of step (every 4 beats)
        const freq = count % 4 === 0 ? 1000 : 750;
        playTone(freq, 0.05, 0.2);
        count++;
      }, intervalMs);
    } else if (metronomeRef.current) {
      clearInterval(metronomeRef.current);
    }
    return () => {
      if (metronomeRef.current) clearInterval(metronomeRef.current);
    };
  }, [metronomeActive, metronomeBpm]);

  // Convert stored ISO Gregorian date (YYYY-MM-DD) to Persian DateObject for display
  const parseIsoToJalali = (isoDate?: string): DateObject | null => {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
    try {
      return new DateObject({
        date: isoDate,
        format: 'YYYY-MM-DD',
        calendar: gregorian,
        locale: gregorian_en,
      }).convert(persian, persian_fa);
    } catch {
      return null;
    }
  };

  // Steps configuration
  const steps: Array<{
    id: StepKey;
    title: string;
    shortTitle: string;
    subtitle: string;
    icon: React.ReactNode;
    color: string;
    isCompleted: boolean;
  }> = [
    {
      id: 'demographics',
      title: 'مشخصات و ترکیب بدنی',
      shortTitle: 'مشخصات',
      subtitle: 'قد، وزن، دور کمر/باسن و شاخص BMI',
      icon: <Scale className="w-4 h-4" />,
      color: 'blue',
      isCompleted: Boolean(athlete.name && athlete.height > 0 && athlete.weight > 0),
    },
    {
      id: 'endurance',
      title: 'استقامت عضلانی',
      shortTitle: 'استقامت',
      subtitle: 'تست شنا سوئدی و درازنشست',
      icon: <Activity className="w-4 h-4" />,
      color: 'emerald',
      isCompleted: Boolean(athlete.pushUps > 0 || athlete.curlsUp > 0),
    },
    {
      id: 'strength',
      title: 'قدرت بیشینه',
      shortTitle: 'قدرت',
      subtitle: 'تخمین 1RM بر اساس بیشترین وزنه و حداکثر تکرار',
      icon: <Dumbbell className="w-4 h-4" />,
      color: 'violet',
      isCompleted: Boolean(athlete.threeRmWeight > 0),
    },
    {
      id: 'cardio',
      title: 'توان کاری (Cindy)',
      shortTitle: 'توان کاری',
      subtitle: 'پروتکل Cindy (۲۰ دقیقه AMRAP: ۵ بارفیکس، ۱۰ شنا، ۱۵ اسکوات)',
      icon: <Heart className="w-4 h-4" />,
      color: 'rose',
      isCompleted: Boolean((athlete.cindyRounds || 0) > 0 || (athlete.cindyExtraReps || 0) > 0),
    },
    {
      id: 'summary',
      title: 'خلاصه و کارنامه',
      shortTitle: 'خلاصه',
      subtitle: 'مرور وضعیت غربالگری ریسک و پروفایل عملکردی هنجاری',
      icon: <Award className="w-4 h-4" />,
      color: 'orange',
      isCompleted: true,
    },
  ];

  const currentStep = steps[currentStepIndex];

  const goToNextStep = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(i => i + 1);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  const goToPrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(i => i - 1);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  // Format mm:ss
  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainder = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const handleFinalSubmitAndShowSummary = async () => {
    setIsSubmittingFinal(true);
    let synced = true;
    if (onSaveAndSync) {
      synced = await onSaveAndSync();
    }
    setLastFinalSynced(synced);
    setIsSubmittingFinal(false);
    setIsSummarySheetOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const tierPillStyle = (tier: NormativeTier) => {
    switch (tier) {
      case 'elite':
        return 'bg-[#ECFDF5] text-[#059669] border-emerald-200';
      case 'excellent':
        return 'bg-blue-50 text-[#1E40AF] border-blue-200';
      case 'good':
        return 'bg-slate-100 text-[#0F172A] border-slate-200';
      case 'average':
        return 'bg-[#FFFBEB] text-[#D97706] border-amber-200';
      case 'poor':
        return 'bg-[#FEF2F2] text-[#DC2626] border-rose-200';
      default:
        return 'bg-slate-50 text-[#64748B] border-slate-200';
    }
  };

  if (isSummarySheetOpen) {
    const clinical = buildThreeLayerReport(athlete, metrics);
    const bodyStd = clinical.performanceProfile.find(p => p.key === 'bodyComposition');
    const enduranceStd = clinical.performanceProfile.find(p => p.key === 'endurance');
    const strengthStd = clinical.performanceProfile.find(p => p.key === 'strength');
    const cindyStd = clinical.performanceProfile.find(p => p.key === 'metabolic');
    const hasScreeningData =
      clinical.screening.fms.complete || clinical.screening.fms.total !== null || clinical.screening.yBalanceHasData;

    const trafficStyle =
      clinical.screening.status === 'red'
        ? { pill: 'bg-[#FEF2F2] text-[#DC2626] border-rose-200', dot: 'bg-[#DC2626]' }
        : clinical.screening.status === 'yellow'
          ? { pill: 'bg-[#FFFBEB] text-[#D97706] border-amber-200', dot: 'bg-[#D97706]' }
          : { pill: 'bg-[#ECFDF5] text-[#059669] border-emerald-200', dot: 'bg-[#059669]' };

    return (
      <div className="space-y-5 animate-fadeIn">
        {/* Summary Sheet Header & Sync Confirmation */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
            <div className="space-y-1 min-w-0">
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                  lastFinalSynced === false
                    ? 'bg-[#FFFBEB] text-[#D97706] border-amber-200'
                    : 'bg-[#ECFDF5] text-[#059669] border-emerald-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lastFinalSynced === false
                    ? 'در پیشنویس محلی ذخیره شد (در انتظار اتصال به سرور)'
                    : 'ارزیابی با موفقیت ثبت و همگام‌سازی شد'}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-[#0F172A] pt-1">
                برگه خلاصه ارزیابی: {athlete.name || 'ورزشکار'}
              </h2>
              <p className="text-xs text-[#64748B]">
                تاریخ ارزیابی: <strong className="text-[#0F172A]">{formatPersianDate(athlete.date)}</strong> · رده سنی{' '}
                <span className="ltr-metric font-bold text-[#1E40AF]">ACSM {clinical.ageGroup}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsSummarySheetOpen(false)}
                className="min-h-10 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#475569] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>بازگشت و ویرایش</span>
              </button>
              {onExportPdf && (
                <button
                  type="button"
                  onClick={() => onExportPdf('full')}
                  className="min-h-10 px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <FileText className="w-4 h-4" />
                  <span>درخواست و صدور کارنامه PDF</span>
                </button>
              )}
            </div>
          </div>

          {/* 1. Demographics & Body Composition */}
          <section className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[#0F172A]">
                <Scale className="w-4 h-4 text-[#1E40AF]" />
                <span>مشخصات و ترکیب بدنی</span>
              </div>
              {bodyStd && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] text-[#64748B]">{bodyStd.citation}</span>
                  <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${tierPillStyle(bodyStd.tier)}`}>
                    {bodyStd.tierLabelFa}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0] min-w-0">
                <span className="text-[10px] text-[#64748B] block">جنسیت / سن</span>
                <strong className="text-[#0F172A] block mt-0.5 truncate">
                  {athlete.gender === 'male' ? 'آقا' : 'خانم'} · {toPersianDigits(athlete.age)} سال
                </strong>
              </div>
              <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0] min-w-0">
                <span className="text-[10px] text-[#64748B] block">قد</span>
                <strong className="ltr-metric text-[#0F172A] block mt-0.5">{athlete.height} cm</strong>
              </div>
              <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0] min-w-0">
                <span className="text-[10px] text-[#64748B] block">وزن</span>
                <strong className="ltr-metric text-[#0F172A] block mt-0.5">{athlete.weight} kg</strong>
              </div>
              <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0] min-w-0">
                <span className="text-[10px] text-[#64748B] block">شاخص BMI</span>
                <strong className="ltr-metric text-[#1E40AF] block mt-0.5">{metrics.bmi}</strong>
                <span className="text-[10px] text-[#64748B]">{metrics.bmiCategoryLabelFa}</span>
              </div>
              <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0] min-w-0">
                <span className="text-[10px] text-[#64748B] block">نسبت WHR</span>
                <strong className="ltr-metric text-[#1E40AF] block mt-0.5">{metrics.whr}</strong>
                <span className="text-[10px] text-[#64748B]">{bodyStd?.secondaryDisplay.split('·')[1]?.trim() || ''}</span>
              </div>
              <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0] min-w-0">
                <span className="text-[10px] text-[#64748B] block">کمر / باسن</span>
                <strong className="ltr-metric text-[#0F172A] block mt-0.5">
                  {athlete.waist} / {athlete.hip} cm
                </strong>
              </div>
            </div>
          </section>

          {/* 2, 3, 4: Endurance, Maximal Strength, Cindy Work Capacity */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Muscular Endurance */}
            <section className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#0F172A]">
                  <Activity className="w-4 h-4 text-[#059669]" />
                  <span>استقامت عضلانی</span>
                </div>
                {enduranceStd && (
                  <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tierPillStyle(enduranceStd.tier)}`}>
                    {enduranceStd.tierLabelFa}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0]">
                  <span className="text-[10px] text-[#64748B] block">شنا سوئدی</span>
                  <strong className="ltr-metric text-base text-[#0F172A]">{athlete.pushUps}</strong>
                </div>
                <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0]">
                  <span className="text-[10px] text-[#64748B] block">درازنشست</span>
                  <strong className="ltr-metric text-base text-[#0F172A]">{athlete.curlsUp}</strong>
                </div>
              </div>
              <div className="text-[10px] text-[#64748B]">
                {enduranceStd?.secondaryDisplay} · {enduranceStd?.citation}
              </div>
            </section>

            {/* Maximal Strength */}
            <section className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#0F172A]">
                  <Dumbbell className="w-4 h-4 text-[#1E40AF]" />
                  <span>قدرت بیشینه</span>
                </div>
                {strengthStd && (
                  <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tierPillStyle(strengthStd.tier)}`}>
                    {strengthStd.tierLabelFa}
                  </span>
                )}
              </div>
              <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0] space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#64748B] truncate">{athlete.threeRmExercise || 'حرکت پایه'}</span>
                  <span className="ltr-metric text-[11px] font-bold text-[#475569] shrink-0">
                    {athlete.threeRmWeight} kg × {athlete.threeRmReps ?? 3}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <strong className="ltr-metric text-base text-[#1E40AF]">1RM: {metrics.estimatedOneRmAverage} kg</strong>
                  <span className="ltr-metric text-xs font-bold text-[#0F172A]">{metrics.strengthToWeightRatio}x وزن بدن</span>
                </div>
              </div>
              <div className="text-[10px] text-[#64748B]">{strengthStd?.citation}</div>
            </section>

            {/* Work Capacity (Cindy) — No VO2 Max */}
            <section className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#0F172A]">
                  <Heart className="w-4 h-4 text-rose-600" />
                  <span>توان کاری (Cindy)</span>
                </div>
                {cindyStd && (
                  <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tierPillStyle(cindyStd.tier)}`}>
                    {cindyStd.tierLabelFa}
                  </span>
                )}
              </div>
              <div className="bg-white rounded-lg p-2.5 border border-[#E2E8F0] space-y-1 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <strong className="ltr-metric text-base text-[#0F172A]">{metrics.cindyTotalReps} reps</strong>
                  <span className="text-xs font-bold text-[#1E40AF]">{metrics.cindyRoundsDisplay}</span>
                </div>
                <div className="text-[10px] text-[#64748B]">۲۰ دقیقه AMRAP (۵ بارفیکس · ۱۰ شنا · ۱۵ اسکوات)</div>
              </div>
              <div className="text-[10px] text-[#64748B]">{cindyStd?.citation}</div>
            </section>
          </div>

          {/* 5. Movement Screening & Balance (only if recorded) */}
          {hasScreeningData && (
            <section className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[#0F172A]">
                  <ShieldCheck className="w-4 h-4 text-[#1E40AF]" />
                  <span>غربالگری حرکتی (FMS) و تعادل پویا (Y-Balance)</span>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${trafficStyle.pill}`}>
                  <span className={`w-2 h-2 rounded-full ${trafficStyle.dot}`} />
                  <span>{clinical.screening.labelFa}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-white rounded-lg p-3 border border-[#E2E8F0] flex items-center justify-between gap-2">
                  <span className="text-[#475569] font-semibold">ارزیابی حرکتی FMS (Cook)</span>
                  <strong className="ltr-metric text-[#0F172A]">
                    {clinical.screening.fms.total !== null ? `${clinical.screening.fms.total}/21` : 'ثبت نشده'}
                  </strong>
                </div>
                <div className="bg-white rounded-lg p-3 border border-[#E2E8F0] flex items-center justify-between gap-2">
                  <span className="text-[#475569] font-semibold">تعادل Y-Balance (Plisky)</span>
                  <strong className="ltr-metric text-[#0F172A]">
                    {clinical.screening.yBalanceHasData
                      ? `${clinical.screening.yBalanceCompositeAvg}% · Δ ${clinical.screening.yBalanceAnteriorAsymCm}cm`
                      : 'ثبت نشده'}
                  </strong>
                </div>
              </div>

              {clinical.screening.flags.length > 0 && (
                <div className="space-y-1.5">
                  {clinical.screening.flags.map((flag, i) => (
                    <div
                      key={`${flag.source}-${i}`}
                      className={`flex items-start gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg border ${
                        flag.level === 'red'
                          ? 'bg-[#FEF2F2] text-[#DC2626] border-rose-200'
                          : 'bg-[#FFFBEB] text-[#D97706] border-amber-200'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{flag.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Coach Notes (if entered) */}
          {athlete.notes?.trim() && (
            <section className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1 text-xs">
              <span className="font-bold text-[#475569] block">یادداشت مربی:</span>
              <p className="text-[#0F172A] leading-6 whitespace-pre-wrap">{athlete.notes}</p>
            </section>
          )}

          {/* Bottom Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
            <button
              type="button"
              onClick={() => setIsSummarySheetOpen(false)}
              className="min-h-10 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#475569] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>بازگشت و ویرایش</span>
            </button>
            {onExportPdf && (
              <button
                type="button"
                onClick={() => onExportPdf('full')}
                className="min-h-10 px-5 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <FileText className="w-4 h-4" />
                <span>درخواست و صدور کارنامه PDF</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Clean Active Stage Title */}
      <div className="pb-3 border-b border-[#E2E8F0] flex items-center gap-2">
        <span className="text-[#1E40AF] shrink-0">{currentStep.icon}</span>
        <h2 className="text-base sm:text-lg font-black text-[#0F172A] tracking-tight">
          {currentStep.title}
        </h2>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: Demographics & Anthropometry (Height, Weight, Waist, Hip, BMI, WHR) */}
      {/* ========================================================================= */}
      {currentStep.id === 'demographics' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Athlete Info */}
          <div className="club-surface rounded-[1.5rem] p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-black text-slate-900">مشخصات آزمودنی و اطلاعات پایه</h2>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">پروفایل ورزشکار</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Profile Image */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  عکس پروفایل (اختیاری)
                </label>
                <div className="flex items-center gap-2">
                  {athlete.profileImage ? (
                    <div className="relative w-10 h-10 rounded-full overflow-hidden border border-slate-200 shrink-0">
                      <img src={athlete.profileImage} alt="Profile" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => onChange({ profileImage: undefined })}
                        className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity text-[10px]"
                      >
                        حذف
                      </button>
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-slate-400" />
                    </div>
                  )}
                  <div className="flex-1 relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const img = new Image();
                            img.onload = () => {
                              const canvas = document.createElement('canvas');
                              const MAX_SIZE = 128;
                              let width = img.width;
                              let height = img.height;
                              if (width > height) {
                                if (width > MAX_SIZE) {
                                  height *= MAX_SIZE / width;
                                  width = MAX_SIZE;
                                }
                              } else {
                                if (height > MAX_SIZE) {
                                  width *= MAX_SIZE / height;
                                  height = MAX_SIZE;
                                }
                              }
                              canvas.width = width;
                              canvas.height = height;
                              const ctx = canvas.getContext('2d');
                              if (ctx) {
                                ctx.drawImage(img, 0, 0, width, height);
                                const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.6);
                                onChange({ profileImage: compressedDataUrl });
                              }
                            };
                            img.src = event.target?.result as string;
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <button
                      type="button"
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition-all"
                    >
                      انتخاب عکس
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  نام و نام خانوادگی
                </label>
                <input
                  type="text"
                  value={athlete.name}
                  onChange={(e) => onChange({ name: e.target.value })}
                  placeholder="مثلاً: علی رضایی"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00]/20 focus:border-[#FF6B00] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  جنسیت
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ gender: 'male' })}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                      athlete.gender === 'male'
                        ? 'bg-[#FF6B00]/10 text-[#FF6B00] border-[#FF6B00]/40 ring-1 ring-[#FF6B00]/20'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    مرد (Male)
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ gender: 'female' })}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                      athlete.gender === 'female'
                        ? 'bg-[#FF6B00]/10 text-[#FF6B00] border-[#FF6B00]/40 ring-1 ring-[#FF6B00]/20'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    زن (Female)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  سن (سال)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="10"
                  max="90"
                  value={athlete.age || ''}
                  onChange={(e) => onChange({ age: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00]/20 focus:border-[#FF6B00] transition-all"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 whitespace-nowrap">
                  تاریخ ارزیابی (شمسی)
                </label>
                <DatePicker
                  value={parseIsoToJalali(athlete.date)}
                  onChange={(val) => {
                    if (!val || Array.isArray(val)) return;
                    const iso = val.convert(gregorian, gregorian_en).format('YYYY-MM-DD');
                    onChange({ date: iso });
                  }}
                  calendar={persian}
                  locale={persian_fa}
                  format="YYYY/MM/DD"
                  calendarPosition="bottom-right"
                  editable={false}
                  placeholder="انتخاب تاریخ شمسی"
                  containerClassName="w-full"
                  inputClass="w-full min-h-10 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 text-center focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1E40AF]/20 focus:border-[#1E40AF] transition-all cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Anthropometry Inputs */}
          <div className="club-surface rounded-[1.5rem] p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-black text-slate-900">
                  ترکیب بدنی و آنتروپومتری (قد، وزن، دور کمر و باسن)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onInspectFormula('BMI')}
                className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                <span>فرمول‌های BMI و WHR</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-500 mb-1">
                  قد (Height)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={athlete.height || ''}
                    onChange={(e) => onChange({ height: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-lg font-mono font-bold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400">cm</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-500 mb-1">
                  وزن (Weight)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={athlete.weight || ''}
                    onChange={(e) => onChange({ weight: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-lg font-mono font-bold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400">kg</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-500 mb-1">
                  دور کمر (Waist)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={athlete.waist || ''}
                    onChange={(e) => onChange({ waist: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-lg font-mono font-bold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400">cm</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-500 mb-1">
                  دور باسن (Hip)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={athlete.hip || ''}
                    onChange={(e) => onChange({ hip: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-lg font-mono font-bold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400">cm</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: Muscular Endurance & Core (Push-ups, Curl-ups, Plank + Stopwatch) */}
      {/* ========================================================================= */}
      {currentStep.id === 'endurance' && (
        <div className="club-surface rounded-[1.5rem] p-5 animate-fadeIn">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-black text-slate-900">
                استقامت عضلانی (شنا سوئدی و درازنشست)
              </h2>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">آزمون‌های استقامتی تکراری</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Push-ups with Counter Buttons */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col justify-between">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  تست شنا سوئدی (Push-up)
                </label>
                <p className="text-[10px] text-slate-500 mb-2">حداکثر تکرار صحیح یا در ۱ دقیقه</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ pushUps: Math.max(0, (athlete.pushUps || 0) - 1) })}
                    className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-100 active:scale-95 transition-all"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={athlete.pushUps}
                    onChange={(e) => onChange({ pushUps: Math.max(0, Number(e.target.value)) })}
                    className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xl font-mono font-black text-center focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => onChange({ pushUps: (athlete.pushUps || 0) + 1 })}
                    className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600 active:scale-95 transition-all shadow-xs shadow-emerald-500/20 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Curl-ups with Counter Buttons */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col justify-between">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  تست درازنشست / کرانچ (Curl-up)
                </label>
                <p className="text-[10px] text-slate-500 mb-2">تعداد تکرار استاندارد با ریتم ۵۰ bpm</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ curlsUp: Math.max(0, (athlete.curlsUp || 0) - 1) })}
                    className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={athlete.curlsUp}
                    onChange={(e) => onChange({ curlsUp: Math.max(0, Number(e.target.value)) })}
                    className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xl font-mono font-black text-center focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => onChange({ curlsUp: (athlete.curlsUp || 0) + 1 })}
                    className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600 active:scale-95 transition-all shadow-xs shadow-emerald-500/20 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: Maximal Strength & Dynamic 1RM Estimation (Weight × Max Reps) */}
      {/* ========================================================================= */}
      {currentStep.id === 'strength' && (
        <div className="club-surface rounded-[1.5rem] p-5 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-[#1E40AF]" />
              <h2 className="text-sm font-black text-slate-900">
                قدرت بیشینه و محاسبه 1RM (بر اساس بیشترین وزنه و حداکثر تکرار)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onInspectFormula('1RM')}
              className="flex items-center gap-1 text-xs text-[#1E40AF] hover:underline font-semibold cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
              <span>فرمول‌های Brzycki و Epley</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Exercise Name */}
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                نام حرکت آزمون
              </label>
              <div className="flex flex-wrap gap-1 mb-2">
                {['اسکات پا', 'پرس سینه', 'ددلیفت'].map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => onChange({ threeRmExercise: ex })}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                      athlete.threeRmExercise === ex
                        ? 'bg-blue-50 text-[#1E40AF] border-blue-200'
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {ex}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={athlete.threeRmExercise}
                onChange={(e) => onChange({ threeRmExercise: e.target.value })}
                placeholder="مثلاً اسکات پا، پرس سینه"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1E40AF]/20 focus:border-[#1E40AF]"
              />
            </div>

            {/* Heaviest Weight Lifted */}
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                بیشترین وزنه جابجاشده (کیلوگرم)
              </label>
              <p className="text-[10px] text-slate-400 mb-2">وزنه‌ای که فرد با فرم صحیح اجرا کرده است</p>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  value={athlete.threeRmWeight || ''}
                  onChange={(e) => onChange({ threeRmWeight: Math.max(0, Number(e.target.value)) })}
                  placeholder="مثلاً ۸۰"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xl ltr-metric font-bold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1E40AF]/20 focus:border-[#1E40AF]"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-400">kg</span>
              </div>
            </div>

            {/* Max Reps Performed */}
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                حداکثر تکرار با این وزنه (Reps)
              </label>
              <div className="flex flex-wrap gap-1 mb-2">
                {[1, 3, 5, 8, 10].map((r) => {
                  const activeReps = athlete.threeRmReps ?? 3;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onChange({ threeRmReps: r })}
                      className={`px-2 py-0.5 rounded-md text-[11px] ltr-metric font-bold border transition-all cursor-pointer ${
                        activeReps === r
                          ? 'bg-blue-50 text-[#1E40AF] border-blue-200'
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {r}RM
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange({ threeRmReps: Math.max(1, (athlete.threeRmReps ?? 3) - 1) })}
                  className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="30"
                  value={athlete.threeRmReps ?? 3}
                  onChange={(e) => {
                    const v = Math.max(1, Math.min(30, Math.round(Number(e.target.value) || 1)));
                    onChange({ threeRmReps: v });
                  }}
                  className="w-full min-w-0 px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xl ltr-metric font-bold text-center focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1E40AF]/20 focus:border-[#1E40AF]"
                />
                <button
                  type="button"
                  onClick={() => onChange({ threeRmReps: Math.min(30, (athlete.threeRmReps ?? 3) + 1) })}
                  className="w-10 h-10 rounded-xl bg-[#1E40AF] text-white flex items-center justify-center hover:bg-blue-800 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 4: CrossFit Cindy Benchmark (Replaces YMCA Step Test) & Gait Pro IMU */}
      {/* ========================================================================= */}
      {currentStep.id === 'cardio' && (
        <div className="space-y-5 animate-fadeIn">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-[#1E40AF]" />
                <h2 className="text-sm font-black text-[#0F172A]">
                  استقامت متابولیک و توان کاری (پروتکل Cindy - ۲۰ دقیقه AMRAP)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {onExportPdf && (
                  <button
                    type="button"
                    onClick={() => onExportPdf('fitness')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-bold text-[#1E40AF] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>خروجی PDF این بخش</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onInspectFormula('Cindy')}
                  className="flex items-center gap-1 text-xs text-[#1E40AF] hover:underline font-semibold cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>پروتکل Cindy و امتیازدهی</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl text-[11px] text-[#1E40AF] mb-4">
              هر راند کامل شامل <strong>۵ بارفیکس (Pull-ups) + ۱۰ شنا سوئدی (Push-ups) + ۱۵ اسکوات آزاد (Air Squats)</strong> برابر با ۳۰ تکرار در مدت ۲۰ دقیقه است.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">تعداد راند کامل</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="60"
                  value={athlete.cindyRounds ?? ''}
                  onChange={(e) => onChange({ cindyRounds: Math.max(0, Number(e.target.value)) })}
                  className="w-full min-h-11 px-3 py-2 bg-slate-50 border border-[#E2E8F0] rounded-xl text-xl ltr-metric font-bold text-center focus:bg-white"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">تکرار اضافه (۰–۲۹)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="29"
                  value={athlete.cindyExtraReps ?? ''}
                  onChange={(e) => onChange({ cindyExtraReps: Math.max(0, Math.min(29, Number(e.target.value))) })}
                  className="w-full min-h-11 px-3 py-2 bg-slate-50 border border-[#E2E8F0] rounded-xl text-xl ltr-metric font-bold text-center focus:bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Y-Balance is rendered in its dedicated Biomechanics -> Y-Balance category (YBalanceAssessment.tsx) */}
      {false && (
        <div className="club-surface rounded-[1.5rem] p-5 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-black text-slate-900">
                تست تعادل ستاره‌ای / ایگرگ (Y-Balance Test)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {onExportPdf && (
                <button
                  type="button"
                  onClick={() => onExportPdf('ybalance')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-bold text-[#1E40AF] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>خروجی PDF این بخش</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onInspectFormula('Y-Balance')}
                className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                <span>فرمول Composite Score و عدم‌تقارن</span>
              </button>
            </div>
          </div>

          {/* Limb Length */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 pb-4 border-b border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                طول اندام تحتانی پای راست (Limb Length R)
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={athlete.limbLengthRight || ''}
                  onChange={(e) => onChange({ limbLengthRight: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-400">cm</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                طول اندام تحتانی پای چپ (Limb Length L)
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={athlete.limbLengthLeft || ''}
                  onChange={(e) => onChange({ limbLengthLeft: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold"
                />
                <span className="absolute left-3 top-2.5 text-xs text-slate-400">cm</span>
              </div>
            </div>
          </div>

          {/* Reach Directions Table */}
          <div className="overflow-x-auto mb-4">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold">
                  <th className="py-2 px-3">جهت دسترسی (Reach Direction)</th>
                  <th className="py-2 px-3">پای راست (Right Leg - cm)</th>
                  <th className="py-2 px-3">پای چپ (Left Leg - cm)</th>
                  <th className="py-2 px-3">تفاوت (Difference)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700">
                    قدامی (Anterior)
                    <span className="text-[10px] text-slate-400 block">ریسک آسیب در اختلاف بیش از ۴ سانتی‌متر</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      value={athlete.anteriorRight || ''}
                      onChange={(e) => onChange({ anteriorRight: Number(e.target.value) })}
                      className="w-24 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-center"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      value={athlete.anteriorLeft || ''}
                      onChange={(e) => onChange({ anteriorLeft: Number(e.target.value) })}
                      className="w-24 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-center"
                    />
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold">
                    <span
                      className={`px-2 py-0.5 rounded ${
                        metrics.hasAnteriorAsymmetryRisk ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {metrics.anteriorAsymmetry} cm {metrics.hasAnteriorAsymmetryRisk ? '⚠️ عدم‌تقارن' : '✓ نرمال'}
                    </span>
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700">
                    خلفی - داخلی (Posteromedial)
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      value={athlete.posteromedialRight || ''}
                      onChange={(e) => onChange({ posteromedialRight: Number(e.target.value) })}
                      className="w-24 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-center"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      value={athlete.posteromedialLeft || ''}
                      onChange={(e) => onChange({ posteromedialLeft: Number(e.target.value) })}
                      className="w-24 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-center"
                    />
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">
                    {Math.abs(athlete.posteromedialRight - athlete.posteromedialLeft).toFixed(1)} cm
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700">
                    خلفی - خارجی (Posterolateral)
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      value={athlete.posterolateralRight || ''}
                      onChange={(e) => onChange({ posterolateralRight: Number(e.target.value) })}
                      className="w-24 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-center"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      value={athlete.posterolateralLeft || ''}
                      onChange={(e) => onChange({ posterolateralLeft: Number(e.target.value) })}
                      className="w-24 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-center"
                    />
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">
                    {Math.abs(athlete.posterolateralRight - athlete.posterolateralLeft).toFixed(1)} cm
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Calculated Y-Balance Results */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                کامپوزیت پای راست
              </span>
              <p className="text-xl font-mono font-black text-slate-800 mt-0.5">
                {metrics.yBalanceRightComposite}%
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                کامپوزیت پای چپ
              </span>
              <p className="text-xl font-mono font-black text-slate-800 mt-0.5">
                {metrics.yBalanceLeftComposite}%
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                وضعیت تقارن عملکردی
              </span>
              <p className="text-xs font-bold text-slate-800 mt-1">
                {metrics.yBalanceRatingLabelFa}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 6: Summary & Field Coaching Insights (Wizard only — 3-Layer Clinical Architecture) */}
      {/* ========================================================================= */}
      {currentStep.id === 'summary' && (() => {
        const clinical = buildThreeLayerReport(athlete, metrics);
        const trafficBadge =
          clinical.screening.status === 'red'
            ? 'bg-[#FEF2F2] text-[#DC2626] border-rose-200'
            : clinical.screening.status === 'yellow'
              ? 'bg-[#FFFBEB] text-[#D97706] border-amber-200'
              : 'bg-[#ECFDF5] text-[#059669] border-emerald-200';

        return (
          <div className="club-surface rounded-[1.5rem] p-6 animate-fadeIn space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#1E40AF] flex items-center justify-center font-bold shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    خلاصه بالینی و عملکردی {athlete.name}
                  </h2>
                  <span className="text-xs text-slate-500">غربالگری ریسک آسیب · پروفایل عملکردی هنجاری</span>
                </div>
              </div>
              {onExportPdf && (
                <button
                  type="button"
                  onClick={() => onExportPdf('full')}
                  className="min-h-10 px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <FileText className="w-4 h-4" />
                  <span>صدور کارنامه PDF ماژولار</span>
                </button>
              )}
            </div>

            {/* 2-Card Clinical Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Card 1: Screening Traffic Light */}
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#64748B]">غربالگری ریسک آسیب</span>
                  <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${trafficBadge}`}>
                    {clinical.screening.labelFa}
                  </span>
                </div>
                <div className="text-[10px] text-[#64748B]">{clinical.screening.citation}</div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="bg-white rounded-lg p-2 border border-[#E2E8F0]">
                    <span className="text-[10px] text-[#64748B] block">FMS خام</span>
                    <strong className="ltr-metric text-[#0F172A]">
                      {clinical.screening.fms.total !== null ? `${clinical.screening.fms.total}/21` : '--/21'}
                    </strong>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-[#E2E8F0]">
                    <span className="text-[10px] text-[#64748B] block">Y-Balance</span>
                    <strong className="ltr-metric text-[#0F172A]">
                      {clinical.screening.yBalanceHasData ? `${clinical.screening.yBalanceCompositeAvg}%` : '--'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Card 2: Functional Performance Profile */}
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#64748B]">پروفایل عملکردی</span>
                  <span className="ltr-metric text-[10px] text-[#64748B]">ACSM {clinical.ageGroup}</span>
                </div>
                {clinical.performanceProfile.map(p => (
                  <div key={p.key} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#475569] truncate" title={p.citation}>{p.labelFa}</span>
                    <span className="font-bold text-[#0F172A] shrink-0">{p.tierLabelFa}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Coach Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                یادداشت اختصاصی مربی برای این ارزیابی:
              </label>
              <textarea
                rows={3}
                value={athlete.notes || ''}
                onChange={(e) => onChange({ notes: e.target.value })}
                placeholder="توصیه‌های تمرینی، نکات پزشکی یا نقاط تمرکز برای دوره بعد..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1E40AF]/20 focus:border-[#1E40AF] transition-all"
              ></textarea>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* Bottom Floating Navigation */}
      {/* ========================================================================= */}
      <div className="sticky bottom-3 z-20 flex items-center justify-between gap-3 bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-slate-200/80 shadow-lg">
        <button
          type="button"
          onClick={goToPrevStep}
          disabled={currentStepIndex === 0}
          className="flex items-center gap-1.5 min-h-10 px-4 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
          <span>مرحله قبل</span>
        </button>

        {currentStepIndex < steps.length - 1 ? (
          <button
            type="button"
            onClick={goToNextStep}
            className="flex items-center gap-1.5 min-h-10 px-5 py-2 rounded-xl text-xs font-bold transition-all bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white shadow-md shadow-orange-500/20 cursor-pointer"
          >
            <span>مرحله بعد</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinalSubmitAndShowSummary}
            disabled={isSubmittingFinal}
            className="flex items-center gap-1.5 min-h-10 px-5 py-2 rounded-xl text-xs font-extrabold transition-all bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] shadow-xs cursor-pointer disabled:opacity-60"
          >
            {isSubmittingFinal ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>{isSubmittingFinal ? 'در حال ثبت نهایی...' : 'ثبت نهایی و نمایش خلاصه'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
