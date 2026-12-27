import React, { useMemo, useState } from 'react';
import { AthleteData, AssessmentRecord, CalculatedMetrics } from '../types/fitness';
import { calculateAllFitnessMetrics } from '../utils/fitnessCalculations';
import { calculateFms } from '../utils/fms';
import { formatPersianDate, todayLocalIso, toPersianDigits } from '../lib/formatFa';
import {
  History,
  PlusCircle,
  Trash2,
  ChevronDown,
  FileText,
  Radar,
  ArrowLeft,
  Table2,
} from 'lucide-react';

interface PeriodicAssessmentManagerProps {
  athlete: AthleteData;
  metrics: CalculatedMetrics;
  onUpdateAthlete: (updated: AthleteData) => void;
  onExportPdf?: () => void;
}

type AxisKey = 'endurance' | 'strength' | 'cindy' | 'fms' | 'ybalance';

interface TimelineSession {
  id: string;
  isCurrent: boolean;
  title: string;
  date: string;
  weight: number;
  bmi: number;
  pushUps: number;
  curlsUp: number;
  threeRmWeight: number;
  estimatedOneRm: number;
  cindyReps: number;
  cindyRoundsDisplay: string;
  yBalanceComposite: number;
  yBalanceAsymmetry: number;
  fmsTotal: number | null;
  fmsStatusLabel: string;
  notes?: string;
  // Normalized 0..100 values for balanced radar geometry
  radar: Record<AxisKey, number>;
  // Standard normative classifications (shown in tooltip & summary)
  labels: Record<AxisKey, string>;
}

interface AxisComparison {
  key: AxisKey;
  label: string;
  shortLabel: string;
  baseRadar: number;
  newRadar: number;
  baseRaw: string;
  newRaw: string;
  baseNorm: string;
  newNorm: string;
  deltaText: string;
  trend: 'up' | 'down' | 'flat';
}

function hasLiveAssessmentData(athlete: AthleteData): boolean {
  const hasFitness =
    (athlete.height || 0) > 0 ||
    (athlete.weight || 0) > 0 ||
    (athlete.pushUps || 0) > 0 ||
    (athlete.curlsUp || 0) > 0 ||
    (athlete.threeRmWeight || 0) > 0 ||
    (athlete.cindyRounds || 0) > 0 ||
    (athlete.cindyExtraReps || 0) > 0;
  const hasYBalance =
    (athlete.anteriorRight || 0) > 0 ||
    (athlete.anteriorLeft || 0) > 0 ||
    (athlete.posteromedialRight || 0) > 0 ||
    (athlete.posteromedialLeft || 0) > 0 ||
    (athlete.posterolateralRight || 0) > 0 ||
    (athlete.posterolateralLeft || 0) > 0;
  const fms = athlete.fms;
  const hasFms = Boolean(
    fms &&
      Object.entries(fms).some(([k, v]) =>
        k === 'notes' ? Boolean(typeof v === 'string' && v.trim()) : v !== undefined && v !== false
      )
  );
  return hasFitness || hasYBalance || hasFms;
}

function formatSignedDelta(value: number, unit: string): string {
  const rounded = Number(value.toFixed(1));
  if (rounded === 0) return '۰';
  const sign = rounded > 0 ? '+' : '−';
  return `${sign}${toPersianDigits(Math.abs(rounded))}${unit ? ` ${unit}` : ''}`;
}

const AXES_META: Array<{ key: AxisKey; label: string; shortLabel: string; angleDeg: number }> = [
  { key: 'endurance', label: 'استقامت عضلانی', shortLabel: 'استقامت عضلانی', angleDeg: -90 },
  { key: 'strength', label: 'قدرت بیشینه', shortLabel: 'قدرت بیشینه', angleDeg: -18 },
  { key: 'cindy', label: 'توان کاری (Cindy)', shortLabel: 'توان کاری (Cindy)', angleDeg: 54 },
  { key: 'fms', label: 'کیفیت حرکتی (FMS)', shortLabel: 'کیفیت حرکتی (FMS)', angleDeg: 126 },
  { key: 'ybalance', label: 'تعادل و تقارن (Y-Balance)', shortLabel: 'تعادل (Y-Balance)', angleDeg: 198 },
];

export const PeriodicAssessmentManager: React.FC<PeriodicAssessmentManagerProps> = ({
  athlete,
  metrics,
  onUpdateAthlete,
  onExportPdf,
}) => {
  const [showAddSessionModal, setShowAddSessionModal] = useState(false);
  const [selectedBaseId, setSelectedBaseId] = useState<string>('');
  const [selectedNewId, setSelectedNewId] = useState<string>('');
  const [activeAxis, setActiveAxis] = useState<AxisKey | null>(null);
  const [rawTableOpen, setRawTableOpen] = useState(false);

  const [sessionTitleInput, setSessionTitleInput] = useState('');
  const [sessionDateInput, setSessionDateInput] = useState(todayLocalIso());
  const [sessionNotesInput, setSessionNotesInput] = useState('');

  const historyList = athlete.history || [];

  const allSessionsTimeline = useMemo<TimelineSession[]>(() => {
    const buildSession = (
      id: string,
      isCurrent: boolean,
      title: string,
      date: string,
      source: AthleteData,
      calcMetrics: CalculatedMetrics,
      notes?: string
    ): TimelineSession => {
      const fmsRes = calculateFms(source.fms);
      const fmsNorm = fmsRes.total !== null ? Math.round((fmsRes.total / 21) * 100) : 0;
      const hasYData =
        (source.anteriorRight || 0) > 0 ||
        (source.anteriorLeft || 0) > 0 ||
        (source.posteromedialRight || 0) > 0 ||
        (source.posteromedialLeft || 0) > 0 ||
        (source.posterolateralRight || 0) > 0 ||
        (source.posterolateralLeft || 0) > 0;
      const hasEnduranceData = (source.pushUps || 0) > 0 || (source.curlsUp || 0) > 0;
      const hasStrengthData = (source.threeRmWeight || 0) > 0;
      const hasCindyData = calcMetrics.cindyTotalReps > 0;

      return {
        id,
        isCurrent,
        title,
        date,
        weight: source.weight,
        bmi: calcMetrics.bmi,
        pushUps: source.pushUps,
        curlsUp: source.curlsUp,
        threeRmWeight: source.threeRmWeight,
        estimatedOneRm: calcMetrics.estimatedOneRmAverage,
        cindyReps: calcMetrics.cindyTotalReps,
        cindyRoundsDisplay: calcMetrics.cindyRoundsDisplay,
        yBalanceComposite: hasYData ? calcMetrics.yBalanceAverageComposite : 0,
        yBalanceAsymmetry: hasYData ? calcMetrics.anteriorAsymmetry : 0,
        fmsTotal: fmsRes.total,
        fmsStatusLabel: fmsRes.total !== null ? fmsRes.statusLabel : 'ثبت‌نشده',
        notes,
        radar: {
          endurance: hasEnduranceData ? Math.max(0, Math.min(100, Math.round(calcMetrics.muscularEnduranceScore))) : 0,
          strength: hasStrengthData ? Math.max(0, Math.min(100, Math.round(calcMetrics.strengthScore))) : 0,
          cindy: hasCindyData ? Math.max(0, Math.min(100, Math.round(calcMetrics.cindyScore))) : 0,
          fms: fmsNorm,
          ybalance: hasYData ? Math.max(0, Math.min(100, Math.round(calcMetrics.yBalanceScore))) : 0,
        },
        labels: {
          endurance: hasEnduranceData ? calcMetrics.pushUpPercentileLabelFa : 'ثبت‌نشده',
          strength: hasStrengthData ? calcMetrics.strengthCategoryLabelFa : 'ثبت‌نشده',
          cindy: hasCindyData ? calcMetrics.cindyRatingLabelFa : 'ثبت‌نشده',
          fms: fmsRes.total !== null ? fmsRes.statusLabel : 'ثبت‌نشده',
          ybalance: hasYData ? calcMetrics.yBalanceRatingLabelFa : 'ثبت‌نشده',
        },
      };
    };

    const historical = historyList.map((h, idx) => {
      const snapAthlete: AthleteData = {
        ...athlete,
        date: h.date,
        height: h.height ?? athlete.height,
        weight: h.weight,
        waist: h.waist,
        hip: h.hip,
        pushUps: h.pushUps,
        curlsUp: h.curlsUp,
        plankSeconds: h.plankSeconds,
        threeRmWeight: h.threeRmWeight,
        threeRmReps: h.threeRmReps ?? athlete.threeRmReps ?? 3,
        threeRmExercise: h.threeRmExercise || athlete.threeRmExercise,
        cindyRounds: h.cindyRounds ?? 0,
        cindyExtraReps: h.cindyExtraReps ?? 0,
        ymcaRecoveryHeartRate: h.ymcaRecoveryHeartRate,
        limbLengthRight: h.limbLengthRight ?? athlete.limbLengthRight,
        limbLengthLeft: h.limbLengthLeft ?? athlete.limbLengthLeft,
        anteriorRight: h.anteriorRight,
        anteriorLeft: h.anteriorLeft,
        posteromedialRight: h.posteromedialRight,
        posteromedialLeft: h.posteromedialLeft,
        posterolateralRight: h.posterolateralRight,
        posterolateralLeft: h.posterolateralLeft,
        fms: h.fms,
      };
      return buildSession(
        h.id,
        false,
        h.sessionTitle || `دوره ${toPersianDigits(idx + 1)}`,
        h.date,
        snapAthlete,
        calculateAllFitnessMetrics(snapAthlete),
        h.notes
      );
    });

    if (hasLiveAssessmentData(athlete)) {
      historical.push(
        buildSession(
          'current-live-session',
          true,
          'ارزیابی فعال',
          athlete.date || todayLocalIso(),
          athlete,
          metrics,
          athlete.notes
        )
      );
    }

    return historical;
  }, [athlete, historyList, metrics]);

  const hasEnoughSessions = allSessionsTimeline.length >= 2;

  const baseSession = useMemo(() => {
    if (!hasEnoughSessions) return null;
    return allSessionsTimeline.find(s => s.id === selectedBaseId) || allSessionsTimeline[0];
  }, [allSessionsTimeline, hasEnoughSessions, selectedBaseId]);

  const newSession = useMemo(() => {
    if (!hasEnoughSessions) return null;
    return (
      allSessionsTimeline.find(s => s.id === selectedNewId) ||
      allSessionsTimeline[allSessionsTimeline.length - 1]
    );
  }, [allSessionsTimeline, hasEnoughSessions, selectedNewId]);

  const comparisons = useMemo<AxisComparison[]>(() => {
    if (!baseSession || !newSession) return [];

    const baseEnduranceTotal = baseSession.pushUps + baseSession.curlsUp;
    const newEnduranceTotal = newSession.pushUps + newSession.curlsUp;
    const deltaEndurance = newEnduranceTotal - baseEnduranceTotal;

    const deltaOneRm = Number((newSession.estimatedOneRm - baseSession.estimatedOneRm).toFixed(1));
    const deltaCindy = newSession.cindyReps - baseSession.cindyReps;
    const deltaFms =
      baseSession.fmsTotal !== null && newSession.fmsTotal !== null
        ? newSession.fmsTotal - baseSession.fmsTotal
        : null;
    const deltaYBal =
      baseSession.yBalanceComposite > 0 && newSession.yBalanceComposite > 0
        ? Number((newSession.yBalanceComposite - baseSession.yBalanceComposite).toFixed(1))
        : null;

    const resolveTrend = (diff: number | null): 'up' | 'down' | 'flat' => {
      if (diff === null || diff === 0) return 'flat';
      return diff > 0 ? 'up' : 'down';
    };

    return [
      {
        key: 'endurance',
        label: 'استقامت عضلانی',
        shortLabel: 'استقامت عضلانی',
        baseRadar: baseSession.radar.endurance,
        newRadar: newSession.radar.endurance,
        baseRaw:
          baseEnduranceTotal > 0
            ? `شنا ${toPersianDigits(baseSession.pushUps)} · درازونشست ${toPersianDigits(baseSession.curlsUp)}`
            : 'ثبت‌نشده',
        newRaw:
          newEnduranceTotal > 0
            ? `شنا ${toPersianDigits(newSession.pushUps)} · درازونشست ${toPersianDigits(newSession.curlsUp)}`
            : 'ثبت‌نشده',
        baseNorm: baseSession.labels.endurance,
        newNorm: newSession.labels.endurance,
        deltaText:
          baseEnduranceTotal > 0 && newEnduranceTotal > 0
            ? formatSignedDelta(deltaEndurance, 'تکرار')
            : '—',
        trend: baseEnduranceTotal > 0 && newEnduranceTotal > 0 ? resolveTrend(deltaEndurance) : 'flat',
      },
      {
        key: 'strength',
        label: 'قدرت بیشینه',
        shortLabel: 'قدرت بیشینه',
        baseRadar: baseSession.radar.strength,
        newRadar: newSession.radar.strength,
        baseRaw:
          baseSession.estimatedOneRm > 0
            ? `${toPersianDigits(baseSession.estimatedOneRm)} ک‌گ (1RM)`
            : 'ثبت‌نشده',
        newRaw:
          newSession.estimatedOneRm > 0
            ? `${toPersianDigits(newSession.estimatedOneRm)} ک‌گ (1RM)`
            : 'ثبت‌نشده',
        baseNorm: baseSession.labels.strength,
        newNorm: newSession.labels.strength,
        deltaText:
          baseSession.estimatedOneRm > 0 && newSession.estimatedOneRm > 0
            ? formatSignedDelta(deltaOneRm, 'ک‌گ')
            : '—',
        trend:
          baseSession.estimatedOneRm > 0 && newSession.estimatedOneRm > 0
            ? resolveTrend(deltaOneRm)
            : 'flat',
      },
      {
        key: 'cindy',
        label: 'توان کاری (Cindy)',
        shortLabel: 'توان کاری (Cindy)',
        baseRadar: baseSession.radar.cindy,
        newRadar: newSession.radar.cindy,
        baseRaw:
          baseSession.cindyReps > 0
            ? `${toPersianDigits(baseSession.cindyReps)} تکرار (${baseSession.cindyRoundsDisplay})`
            : 'ثبت‌نشده',
        newRaw:
          newSession.cindyReps > 0
            ? `${toPersianDigits(newSession.cindyReps)} تکرار (${newSession.cindyRoundsDisplay})`
            : 'ثبت‌نشده',
        baseNorm: baseSession.labels.cindy,
        newNorm: newSession.labels.cindy,
        deltaText:
          baseSession.cindyReps > 0 && newSession.cindyReps > 0
            ? formatSignedDelta(deltaCindy, 'تکرار')
            : '—',
        trend: baseSession.cindyReps > 0 && newSession.cindyReps > 0 ? resolveTrend(deltaCindy) : 'flat',
      },
      {
        key: 'fms',
        label: 'کیفیت حرکتی (FMS)',
        shortLabel: 'کیفیت حرکتی (FMS)',
        baseRadar: baseSession.radar.fms,
        newRadar: newSession.radar.fms,
        baseRaw: baseSession.fmsTotal !== null ? `${toPersianDigits(baseSession.fmsTotal)} از ۲۱` : 'ثبت‌نشده',
        newRaw: newSession.fmsTotal !== null ? `${toPersianDigits(newSession.fmsTotal)} از ۲۱` : 'ثبت‌نشده',
        baseNorm: baseSession.labels.fms,
        newNorm: newSession.labels.fms,
        deltaText: deltaFms !== null ? formatSignedDelta(deltaFms, 'امتیاز') : '—',
        trend: resolveTrend(deltaFms),
      },
      {
        key: 'ybalance',
        label: 'تعادل و تقارن (Y-Balance)',
        shortLabel: 'تعادل (Y-Balance)',
        baseRadar: baseSession.radar.ybalance,
        newRadar: newSession.radar.ybalance,
        baseRaw:
          baseSession.yBalanceComposite > 0
            ? `${toPersianDigits(baseSession.yBalanceComposite)}٪ (اختلاف ${toPersianDigits(baseSession.yBalanceAsymmetry)} سم)`
            : 'ثبت‌نشده',
        newRaw:
          newSession.yBalanceComposite > 0
            ? `${toPersianDigits(newSession.yBalanceComposite)}٪ (اختلاف ${toPersianDigits(newSession.yBalanceAsymmetry)} سم)`
            : 'ثبت‌نشده',
        baseNorm: baseSession.labels.ybalance,
        newNorm: newSession.labels.ybalance,
        deltaText: deltaYBal !== null ? formatSignedDelta(deltaYBal, '٪') : '—',
        trend: resolveTrend(deltaYBal),
      },
    ];
  }, [baseSession, newSession]);

  const activeComparison = useMemo(
    () => (activeAxis ? comparisons.find(c => c.key === activeAxis) || null : null),
    [activeAxis, comparisons]
  );

  // Save current active form state as a checkpoint in history
  const handleSaveCurrentAsHistoryCheckpoint = () => {
    const newRecord: AssessmentRecord = {
      id: `hist-${Date.now()}`,
      sessionTitle: sessionTitleInput.trim() || `ارزیابی دوره ${toPersianDigits(historyList.length + 1)}`,
      date: sessionDateInput,
      height: athlete.height,
      weight: athlete.weight,
      waist: athlete.waist,
      hip: athlete.hip,
      pushUps: athlete.pushUps,
      curlsUp: athlete.curlsUp,
      plankSeconds: athlete.plankSeconds,
      threeRmWeight: athlete.threeRmWeight,
      threeRmReps: athlete.threeRmReps ?? 3,
      threeRmExercise: athlete.threeRmExercise,
      cindyRounds: athlete.cindyRounds,
      cindyExtraReps: athlete.cindyExtraReps,
      ymcaRecoveryHeartRate: athlete.ymcaRecoveryHeartRate,
      limbLengthRight: athlete.limbLengthRight,
      limbLengthLeft: athlete.limbLengthLeft,
      anteriorRight: athlete.anteriorRight,
      anteriorLeft: athlete.anteriorLeft,
      posteromedialRight: athlete.posteromedialRight,
      posteromedialLeft: athlete.posteromedialLeft,
      posterolateralRight: athlete.posterolateralRight,
      posterolateralLeft: athlete.posterolateralLeft,
      notes: sessionNotesInput.trim() || undefined,
      fms: athlete.fms,
    };

    onUpdateAthlete({
      ...athlete,
      history: [...historyList, newRecord],
    });

    setSessionTitleInput('');
    setSessionNotesInput('');
    setShowAddSessionModal(false);
  };

  const handleDeleteHistorySession = (idToDelete: string) => {
    if (window.confirm('آیا از حذف این دوره ارزیابی اطمینان دارید؟')) {
      onUpdateAthlete({
        ...athlete,
        history: historyList.filter(h => h.id !== idToDelete),
      });
    }
  };

  // Radar Geometry Constants (generous margins so Persian labels never clip on 360px+)
  const CX = 250;
  const CY = 182;
  const RADIUS = 104;

  const polarPoint = (angleDeg: number, pct: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    const r = (Math.max(0, Math.min(100, pct)) / 100) * RADIUS;
    return {
      x: CX + r * Math.cos(rad),
      y: CY + r * Math.sin(rad),
    };
  };

  const buildPolygonPoints = (values: number[]) =>
    AXES_META.map((axis, idx) => {
      const p = polarPoint(axis.angleDeg, values[idx] ?? 0);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

  return (
    <div className="space-y-4 sm:space-y-5 min-w-0">
      {/* Main Card: Header + Overlay Radar Chart */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-6 shadow-xs space-y-5 min-w-0">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1E40AF] shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-[#0F172A] truncate">
                پایش و مقایسه دوره‌ای
              </h3>
              <p className="text-xs text-[#64748B]">
                مقایسه راداری ۵ محور عملکردی در دو تاریخ انتخابی
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onExportPdf && (
              <button
                type="button"
                onClick={onExportPdf}
                className="min-h-9 flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#1E40AF] bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-xl transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>خروجی PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAddSessionModal(true)}
              className="min-h-9 flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold text-[#0F172A] bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>ثبت دوره جدید در تاریخچه</span>
            </button>
          </div>
        </div>

        {/* Empty State when < 2 assessments */}
        {!hasEnoughSessions || !baseSession || !newSession ? (
          <div className="py-12 px-4 text-center space-y-3 bg-[#F8FAFC] rounded-2xl border border-dashed border-[#CBD5E1]">
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#E2E8F0] text-[#94A3B8] flex items-center justify-center mx-auto">
              <Radar className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-[#0F172A]">
              برای مقایسه راداری، حداقل ۲ ارزیابی برای این ورزشکار ثبت کنید.
            </p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto leading-6">
              پس از تکمیل ارزیابی، روی «ثبت دوره جدید در تاریخچه» کلیک کنید تا امکان مقایسه دوره‌ها روی نمودار راداری فعال شود.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Compact 2-Date Selector Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="space-y-1 min-w-0">
                <label
                  htmlFor="radar-base-select"
                  className="flex items-center gap-1.5 text-[11px] font-bold text-[#475569]"
                >
                  <span className="inline-block w-4 border-t-2 border-dashed border-[#64748B]" />
                  <span>تاریخ مبنا (مقایسه):</span>
                </label>
                <select
                  id="radar-base-select"
                  value={baseSession.id}
                  onChange={e => setSelectedBaseId(e.target.value)}
                  className="w-full min-h-9 bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#1E40AF]"
                >
                  {allSessionsTimeline.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.title} — {formatPersianDate(s.date)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 min-w-0">
                <label
                  htmlFor="radar-new-select"
                  className="flex items-center gap-1.5 text-[11px] font-bold text-[#1E40AF]"
                >
                  <span className="inline-block w-4 border-t-2 border-solid border-[#1E40AF]" />
                  <span>تاریخ جدید (فعلی):</span>
                </label>
                <select
                  id="radar-new-select"
                  value={newSession.id}
                  onChange={e => setSelectedNewId(e.target.value)}
                  className="w-full min-h-9 bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#1E40AF]"
                >
                  {allSessionsTimeline.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.title} — {formatPersianDate(s.date)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Responsive Overlay Radar Chart */}
            <div className="relative flex flex-col items-center justify-center pt-1 min-w-0">
              <svg
                dir="ltr"
                viewBox="0 0 500 356"
                className="w-full max-w-[540px] h-auto select-none"
                role="img"
                aria-label="نمودار راداری هم‌پوشانی ۵ محور عملکردی ورزشکار"
              >
                {/* Concentric Pentagon Rings (25, 50, 75, 100) */}
                {[25, 50, 75, 100].map(ring => (
                  <polygon
                    key={ring}
                    points={buildPolygonPoints([ring, ring, ring, ring, ring])}
                    fill={ring === 100 ? 'rgba(248, 250, 252, 0.7)' : 'none'}
                    stroke={ring === 100 ? '#CBD5E1' : '#E2E8F0'}
                    strokeWidth={ring === 100 ? '1.25' : '1'}
                  />
                ))}

                {/* Spokes from Center to Each Axis */}
                {AXES_META.map(axis => {
                  const end = polarPoint(axis.angleDeg, 100);
                  const isHighlighted = activeAxis === axis.key;
                  return (
                    <line
                      key={axis.key}
                      x1={CX}
                      y1={CY}
                      x2={end.x}
                      y2={end.y}
                      stroke={isHighlighted ? '#93C5FD' : '#E2E8F0'}
                      strokeWidth={isHighlighted ? '1.75' : '1'}
                    />
                  );
                })}

                {/* Layer 1: Baseline (Dashed Neutral Slate) */}
                <polygon
                  points={buildPolygonPoints(comparisons.map(c => c.baseRadar))}
                  fill="rgba(100, 116, 139, 0.10)"
                  stroke="#64748B"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  strokeLinejoin="round"
                />

                {/* Layer 2: New / Latest (Bold Brand Blue with Semi-Transparent Fill) */}
                <polygon
                  points={buildPolygonPoints(comparisons.map(c => c.newRadar))}
                  fill="rgba(30, 64, 175, 0.18)"
                  stroke="#1E40AF"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Vertices + Interactive Hit Targets + Axis Labels */}
                {AXES_META.map((axis, idx) => {
                  const comp = comparisons[idx];
                  if (!comp) return null;
                  const pBase = polarPoint(axis.angleDeg, comp.baseRadar);
                  const pNew = polarPoint(axis.angleDeg, comp.newRadar);
                  const pLabel = polarPoint(axis.angleDeg, 122);
                  const isHighlighted = activeAxis === axis.key;

                  let textAnchor: 'middle' | 'start' | 'end' = 'middle';
                  let dx = 0;
                  let dy = 0;
                  if (axis.angleDeg === -90) {
                    textAnchor = 'middle';
                    dy = -4;
                  } else if (axis.angleDeg === -18) {
                    textAnchor = 'start';
                    dx = 4;
                    dy = 4;
                  } else if (axis.angleDeg === 54) {
                    textAnchor = 'start';
                    dx = 2;
                    dy = 12;
                  } else if (axis.angleDeg === 126) {
                    textAnchor = 'end';
                    dx = -2;
                    dy = 12;
                  } else if (axis.angleDeg === 198) {
                    textAnchor = 'end';
                    dx = -4;
                    dy = 4;
                  }

                  return (
                    <g
                      key={axis.key}
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveAxis(axis.key)}
                      onMouseLeave={() => setActiveAxis(null)}
                      onClick={() => setActiveAxis(prev => (prev === axis.key ? null : axis.key))}
                    >
                      {/* Baseline Vertex */}
                      <circle
                        cx={pBase.x}
                        cy={pBase.y}
                        r={isHighlighted ? 4.5 : 3.5}
                        fill="#64748B"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />

                      {/* New Vertex */}
                      <circle
                        cx={pNew.x}
                        cy={pNew.y}
                        r={isHighlighted ? 6 : 4.5}
                        fill="#1E40AF"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />

                      {/* Generous invisible hit area for touch/hover */}
                      <circle cx={pNew.x} cy={pNew.y} r="20" fill="transparent" />
                      <circle cx={pLabel.x} cy={pLabel.y} r="22" fill="transparent" />

                      {/* Axis Persian Label */}
                      <text
                        x={pLabel.x + dx}
                        y={pLabel.y + dy}
                        textAnchor={textAnchor}
                        fill={isHighlighted ? '#1E40AF' : '#334155'}
                        fontSize="12"
                        fontWeight={isHighlighted ? '800' : '700'}
                        style={{ fontFamily: 'Vazirmatn, sans-serif' }}
                      >
                        {axis.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Interactive Tooltip Panel (Raw values + standard classification + delta) */}
              <div className="w-full max-w-xl mt-1">
                {activeComparison ? (
                  <div className="rounded-xl bg-[#0F172A] text-white px-4 py-3 text-xs shadow-md space-y-2 animate-fadeIn">
                    <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <span className="font-extrabold text-sm">{activeComparison.label}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          activeComparison.trend === 'up'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : activeComparison.trend === 'down'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {activeComparison.trend === 'up'
                          ? '▲ بهبود'
                          : activeComparison.trend === 'down'
                            ? '▼ افت'
                            : '— بدون تغییر'}
                        {activeComparison.deltaText !== '—' && (
                          <span className="mr-1">({activeComparison.deltaText})</span>
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                      <div className="rounded-lg bg-white/5 px-3 py-2 space-y-0.5">
                        <div className="text-slate-400">
                          مبنا ({formatPersianDate(baseSession.date)}):
                        </div>
                        <div className="font-extrabold text-white">{activeComparison.baseRaw}</div>
                        <div className="text-slate-300">رده: {activeComparison.baseNorm}</div>
                      </div>
                      <div className="rounded-lg bg-blue-500/15 border border-blue-400/25 px-3 py-2 space-y-0.5">
                        <div className="text-blue-200">
                          جدید ({formatPersianDate(newSession.date)}):
                        </div>
                        <div className="font-extrabold text-white">{activeComparison.newRaw}</div>
                        <div className="text-blue-100">رده: {activeComparison.newNorm}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-[11px] text-[#64748B] py-1.5">
                    برای مشاهده جزئیات خام و رده‌بندی استاندارد، روی هر محور نمودار بروید یا آن را لمس کنید.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5-Row Compact Comparison Summary Card */}
      {hasEnoughSessions && baseSession && newSession && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F1F5F9]">
            <h4 className="text-xs sm:text-sm font-black text-[#0F172A]">
              خلاصه تغییرات ۵ محور عملکردی
            </h4>
            <span className="text-[11px] text-[#64748B]">
              {formatPersianDate(baseSession.date)} ← {formatPersianDate(newSession.date)}
            </span>
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {comparisons.map(row => {
              const isSelected = activeAxis === row.key;
              return (
                <div
                  key={row.key}
                  onMouseEnter={() => setActiveAxis(row.key)}
                  onMouseLeave={() => setActiveAxis(null)}
                  onClick={() => setActiveAxis(prev => (prev === row.key ? null : row.key))}
                  className={`py-3 px-2 -mx-2 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50/50' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#0F172A]">{row.label}</div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#475569] mt-1">
                      <span className="text-[#64748B]">{row.baseRaw}</span>
                      <ArrowLeft className="w-3 h-3 text-[#94A3B8] shrink-0" />
                      <strong className="text-[#0F172A] font-bold">{row.newRaw}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap ${
                        row.trend === 'up'
                          ? 'bg-[#ECFDF5] border-emerald-200 text-[#059669]'
                          : row.trend === 'down'
                            ? 'bg-[#FEF2F2] border-rose-200 text-[#DC2626]'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                      }`}
                    >
                      <span>
                        {row.trend === 'up'
                          ? '▲ بهبود'
                          : row.trend === 'down'
                            ? '▼ افت'
                            : '— بدون تغییر'}
                      </span>
                      {row.deltaText !== '—' && (
                        <span className="opacity-90">({row.deltaText})</span>
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Collapsible Accordion for Raw History Data (Closed by Default) */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setRawTableOpen(prev => !prev)}
          aria-expanded={rawTableOpen}
          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 text-right hover:bg-[#F8FAFC] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#0F172A]">
            <Table2 className="w-4 h-4 text-[#64748B] shrink-0" />
            <span>مشاهده جدول داده‌های خام</span>
            <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-bold text-[#64748B]">
              {toPersianDigits(allSessionsTimeline.length)} دوره
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#64748B] transition-transform shrink-0 ${
              rawTableOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {rawTableOpen && (
          <div className="border-t border-[#E2E8F0] p-3 sm:p-4">
            {allSessionsTimeline.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#64748B]">
                هنوز هیچ ارزیابی ثبت‌شده‌ای برای این ورزشکار وجود ندارد.
              </div>
            ) : (
              <div className="w-full overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full min-w-[680px] text-right text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold">
                    <tr>
                      <th className="py-2.5 px-3">عنوان دوره</th>
                      <th className="py-2.5 px-3">تاریخ</th>
                      <th className="py-2.5 px-3">وزن (ک‌گ)</th>
                      <th className="py-2.5 px-3">شنا / درازونشست</th>
                      <th className="py-2.5 px-3">1RM (ک‌گ)</th>
                      <th className="py-2.5 px-3">Cindy</th>
                      <th className="py-2.5 px-3">FMS</th>
                      <th className="py-2.5 px-3">Y-Balance</th>
                      <th className="py-2.5 px-3">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {allSessionsTimeline.map(session => (
                      <tr
                        key={session.id}
                        className={`hover:bg-[#F8FAFC] transition-colors ${
                          session.isCurrent ? 'bg-blue-50/40 font-bold' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {session.isCurrent ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#1E40AF] text-white font-bold">
                                فعلی
                              </span>
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                            )}
                            <span className="font-bold text-[#0F172A]">{session.title}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-[#475569] whitespace-nowrap">
                          {formatPersianDate(session.date)}
                        </td>
                        <td className="py-2.5 px-3 text-[#0F172A]">
                          {session.weight > 0 ? toPersianDigits(session.weight) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-[#0F172A]">
                          {session.pushUps > 0 || session.curlsUp > 0
                            ? `${toPersianDigits(session.pushUps)} / ${toPersianDigits(session.curlsUp)}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-[#1E40AF] font-bold">
                          {session.estimatedOneRm > 0 ? toPersianDigits(session.estimatedOneRm) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-[#0F172A]">
                          {session.cindyReps > 0 ? `${toPersianDigits(session.cindyReps)} تکرار` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-[#0F172A]">
                          {session.fmsTotal !== null ? `${toPersianDigits(session.fmsTotal)} / ۲۱` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-[#0F172A]">
                          {session.yBalanceComposite > 0
                            ? `${toPersianDigits(session.yBalanceComposite)}٪`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          {!session.isCurrent && (
                            <button
                              type="button"
                              onClick={() => handleDeleteHistorySession(session.id)}
                              className="text-[#94A3B8] hover:text-[#DC2626] transition-colors p-1 cursor-pointer"
                              title="حذف این دوره"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal: Save Snapshot to History */}
      {showAddSessionModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center z-50 p-4"
          onClick={() => setShowAddSessionModal(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl border border-[#E2E8F0]"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
              <h3 className="text-sm font-black text-[#0F172A] flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-[#F59E0B]" />
                ثبت ارزیابی فعلی در تاریخچه
              </h3>
              <button
                type="button"
                onClick={() => setShowAddSessionModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#64748B] leading-6">
              مقادیر فعلی ثبت‌شده برای «{athlete.name}» به‌عنوان یک دوره در تاریخچه ذخیره می‌شود تا روی نمودار راداری قابل مقایسه باشد.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  عنوان دوره ارزیابی:
                </label>
                <input
                  type="text"
                  placeholder="مثلاً: ارزیابی پایان ماه اول"
                  value={sessionTitleInput}
                  onChange={e => setSessionTitleInput(e.target.value)}
                  className="w-full min-h-10 px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:bg-white focus:outline-none focus:border-[#1E40AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  تاریخ ارزیابی:
                </label>
                <input
                  type="date"
                  value={sessionDateInput}
                  onChange={e => setSessionDateInput(e.target.value)}
                  className="w-full min-h-10 px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:bg-white focus:outline-none focus:border-[#1E40AF] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  یادداشت مربی (اختیاری):
                </label>
                <textarea
                  rows={2}
                  placeholder="نکات تمرینی یا تمرکز دوره بعدی..."
                  value={sessionNotesInput}
                  onChange={e => setSessionNotesInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:bg-white focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
              <button
                type="button"
                onClick={() => setShowAddSessionModal(false)}
                className="min-h-9 px-4 py-2 text-xs font-bold text-[#475569] hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleSaveCurrentAsHistoryCheckpoint}
                className="min-h-9 px-4 py-2 text-xs font-extrabold text-[#0F172A] bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] rounded-xl transition-colors cursor-pointer"
              >
                ذخیره در تاریخچه
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
