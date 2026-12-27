import React from 'react';
import { CalculatedMetrics, AthleteData } from '../types/fitness';
import { ShieldCheck, AlertTriangle, FileText, BarChart3 } from 'lucide-react';
import { buildThreeLayerReport, NormativeTier, TrafficLightStatus } from '../utils/normativeStandards';

interface ReadinessOverviewProps {
  metrics: CalculatedMetrics;
  athlete: AthleteData;
  onInspectFormula: (formulaName: string) => void;
  onOpenPdfReport?: () => void;
}

const RADAR_AXES = [
  { key: 'bodyComposition', label: 'ترکیب بدنی', angleDeg: -90 },
  { key: 'muscularStrength', label: 'قدرت بیشینه', angleDeg: -30 },
  { key: 'muscularEndurance', label: 'استقامت عضلانی', angleDeg: 30 },
  { key: 'cardiorespiratory', label: 'استقامت متابولیک (Cindy)', angleDeg: 90 },
  { key: 'dynamicBalance', label: 'تعادل Y-Balance', angleDeg: 150 },
  { key: 'coreStability', label: 'Gait Pro / ثبات', angleDeg: 210 },
] as const;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

const TRAFFIC_STYLES: Record<TrafficLightStatus, { dot: string; pill: string; border: string }> = {
  green: {
    dot: 'bg-[#059669]',
    pill: 'bg-[#ECFDF5] text-[#059669] border-emerald-200',
    border: 'border-[#E2E8F0]',
  },
  yellow: {
    dot: 'bg-[#D97706]',
    pill: 'bg-[#FFFBEB] text-[#D97706] border-amber-200',
    border: 'border-amber-200/80',
  },
  red: {
    dot: 'bg-[#DC2626]',
    pill: 'bg-[#FEF2F2] text-[#DC2626] border-rose-200',
    border: 'border-rose-200/90',
  },
};

const TIER_PILL_STYLES: Record<NormativeTier, string> = {
  elite: 'bg-[#ECFDF5] text-[#059669] border-emerald-200',
  excellent: 'bg-blue-50 text-[#1E40AF] border-blue-200',
  good: 'bg-slate-100 text-[#0F172A] border-slate-200',
  average: 'bg-[#FFFBEB] text-[#D97706] border-amber-200',
  poor: 'bg-[#FEF2F2] text-[#DC2626] border-rose-200',
  unmeasured: 'bg-slate-50 text-[#64748B] border-slate-200',
};

export const ReadinessOverview: React.FC<ReadinessOverviewProps> = ({
  metrics,
  athlete,
  onInspectFormula,
  onOpenPdfReport,
}) => {
  const report = buildThreeLayerReport(athlete, metrics);
  const { ageGroup, screening, performanceProfile } = report;
  const traffic = TRAFFIC_STYLES[screening.status];

  // Radar polygon points (Center: 170, 118; Max Radius: 74)
  const cx = 170;
  const cy = 118;
  const maxR = 74;
  const normR = maxR * 0.75; // 75% target benchmark

  const athletePolygon = RADAR_AXES.map(axis => {
    const val = Math.max(0, Math.min(100, metrics.domainScores[axis.key] || 0));
    const pt = polarToCartesian(cx, cy, (val / 100) * maxR, axis.angleDeg);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  const benchmarkPolygon = RADAR_AXES.map(axis => {
    const pt = polarToCartesian(cx, cy, normR, axis.angleDeg);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  const domainRows = [
    {
      label: '۱. ترکیب بدنی (BMI / WHR)',
      score: metrics.domainScores.bodyComposition,
      metaLeft: `BMI: ${metrics.bmi}`,
      metaRight: `WHR: ${metrics.whr}`,
      isRisk: metrics.bmi >= 30,
    },
    {
      label: '۲. استقامت عضلانی',
      score: metrics.domainScores.muscularEndurance,
      metaLeft: `شنا: ${athlete.pushUps}`,
      metaRight: `درازنشست: ${athlete.curlsUp}`,
      isRisk: false,
    },
    {
      label: metrics.imuHasData ? '۳. بیومکانیک Gait Pro (IMU)' : '۳. ثبات و استقامت مرکزی',
      score: metrics.domainScores.coreStability,
      metaLeft: metrics.imuHasData ? `RSI: ${athlete.imu?.rsi || 0}` : `درازنشست: ${athlete.curlsUp}`,
      metaRight: metrics.imuHasData ? `تقارن: Δ${metrics.imuSymmetryDiff}%` : 'سنسور ثبت نشده',
      isRisk: metrics.imuHasAsymmetryRisk,
    },
    {
      label: '۴. قدرت بیشینه (1RM)',
      score: metrics.domainScores.muscularStrength,
      metaLeft: `1RM: ${metrics.estimatedOneRmAverage} kg`,
      metaRight: `نسبت: ${metrics.strengthToWeightRatio}x`,
      isRisk: false,
    },
    {
      label: '۵. استقامت متابولیک (Cindy)',
      score: metrics.domainScores.cardiorespiratory,
      metaLeft: metrics.cindyRoundsDisplay,
      metaRight: `${metrics.cindyTotalReps} reps`,
      isRisk: false,
    },
    {
      label: '۶. تعادل پویا (Y-Balance)',
      score: metrics.domainScores.dynamicBalance,
      metaLeft: `میانگین: ${metrics.yBalanceAverageComposite}%`,
      metaRight: `اختلاف قدامی: ${metrics.anteriorAsymmetry} cm`,
      isRisk: metrics.hasAnteriorAsymmetryRisk || metrics.yBalanceAverageComposite < 89,
    },
  ];

  return (
    <div className="space-y-4">
      {/* LAYER 1: Injury Risk & Screening Status Card (Traffic Light — FMS + Y-Balance ONLY) */}
      <div className={`bg-white rounded-2xl border ${traffic.border} p-4 sm:p-5 shadow-xs space-y-3.5`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569]">
              <ShieldCheck className="w-4 h-4 text-[#1E40AF] shrink-0" />
              <span>وضعیت غربالگری و ریسک آسیب</span>
            </div>
            <h2 className="text-sm font-black text-[#0F172A] mt-1 truncate">
              {athlete.name || 'ورزشکار منتخب'}
            </h2>
            <span className="text-[11px] text-[#64748B] block mt-0.5">{screening.citation}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 ${traffic.pill}`}
          >
            <span className={`w-2 h-2 rounded-full ${traffic.dot}`} />
            <span>{screening.labelFa}</span>
          </span>
        </div>

        {/* Raw Screening Indicators */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5">
            <span className="text-[10px] font-bold text-[#64748B] block">غربالگری حرکتی (FMS)</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="ltr-metric text-lg font-black text-[#0F172A]">
                {screening.fms.total !== null ? `${screening.fms.total}/21` : '--/21'}
              </span>
              <span className="text-[10px] text-[#64748B]">
                {screening.fms.asymmetryCount > 0
                  ? `${screening.fms.asymmetryCount} عدم تقارن`
                  : screening.fms.limitedPatternCount > 0
                    ? `${screening.fms.limitedPatternCount} نمره ۱`
                    : screening.fms.complete
                      ? 'متقارن'
                      : 'ناقص'}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5">
            <span className="text-[10px] font-bold text-[#64748B] block">تعادل پویا (Y-Balance)</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="ltr-metric text-lg font-black text-[#0F172A]">
                {screening.yBalanceHasData ? `${screening.yBalanceCompositeAvg}%` : '--'}
              </span>
              <span
                className={`ltr-metric text-[10px] font-bold ${
                  screening.yBalanceAnteriorAsymCm > 4 ? 'text-[#DC2626]' : 'text-[#64748B]'
                }`}
              >
                {screening.yBalanceHasData ? `Δ ${screening.yBalanceAnteriorAsymCm}cm` : 'ثبت نشده'}
              </span>
            </div>
          </div>
        </div>

        {/* Screening Flags */}
        {screening.flags.length > 0 ? (
          <div className="space-y-1.5">
            {screening.flags.slice(0, 3).map((flag, i) => (
              <div
                key={`${flag.source}-${i}`}
                className={`flex items-start gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border ${
                  flag.level === 'red'
                    ? 'bg-[#FEF2F2] text-[#DC2626] border-rose-200'
                    : 'bg-[#FFFBEB] text-[#D97706] border-amber-200'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span className="leading-5">{flag.message}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[11px] text-[#059669] bg-[#ECFDF5] border border-emerald-200/80 rounded-lg px-2.5 py-1.5 font-semibold">
            پرچم ریسک در آزمون‌های FMS و Y-Balance مشاهده نشد.
          </div>
        )}
      </div>

      {/* LAYER 2: Functional Performance Profile (Normative Standards — Purely Performance) */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[#1E40AF]" />
            <h3 className="text-xs sm:text-sm font-black text-[#0F172A]">پروفایل عملکردی</h3>
          </div>
          <span className="ltr-metric text-[11px] text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded-md font-bold">
            ACSM {ageGroup}
          </span>
        </div>

        <div className="divide-y divide-[#F1F5F9]">
          {performanceProfile.map(item => (
            <div key={item.key} className="py-3 first:pt-0.5 last:pb-0.5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-[#0F172A]">{item.labelFa}</span>
                  <span className="text-[10px] font-semibold text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded-md">
                    {item.citation}
                  </span>
                </div>
                <div className="text-[11px] text-[#475569] leading-5">
                  <span className="ltr-metric font-bold text-[#0F172A]">{item.rawValueDisplay}</span>
                  {item.isMeasured && (
                    <>
                      <span className="mx-1.5 text-[#CBD5E1]">·</span>
                      <span>{item.secondaryDisplay}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${TIER_PILL_STYLES[item.tier]}`}
                >
                  {item.tierLabelFa}
                </span>
                {item.isMeasured && (
                  <span className="ltr-metric text-[10px] font-medium text-[#64748B]">
                    {item.percentileBand}
                    {item.zScoreEstimate !== null
                      ? ` | z:${item.zScoreEstimate >= 0 ? '+' : ''}${item.zScoreEstimate.toFixed(1)}`
                      : ''}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        {onOpenPdfReport && (
          <button
            type="button"
            onClick={onOpenPdfReport}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] rounded-lg text-xs font-extrabold transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>صدور کارنامه PDF ماژولار</span>
          </button>
        )}
      </div>

      {/* 4. Clinical 6-Axis Radar Chart (High Data-Ink Ratio) */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
          <div>
            <h3 className="text-sm font-black text-[#0F172A]">پروفایل شش‌محوره عملکرد</h3>
            <p className="text-[10px] text-[#64748B]">مقایسه با معیار هدف ۷۵٪ · مرجع: WHO · ACSM · NSCA · Plisky</p>
          </div>
          <button
            type="button"
            onClick={() => onInspectFormula('1RM')}
            className="text-xs font-bold text-[#1E40AF] hover:underline cursor-pointer"
          >
            فرمول‌ها
          </button>
        </div>

        <div className="w-full min-w-0 flex justify-center overflow-hidden">
          <svg className="w-full max-w-[360px] h-[250px] sm:h-[260px]" viewBox="-15 -6 370 252" aria-label="نمودار رادار عملکرد">
            {[0.25, 0.5, 0.75, 1].map(scale => {
              const pts = RADAR_AXES.map(a => {
                const pt = polarToCartesian(cx, cy, maxR * scale, a.angleDeg);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              }).join(' ');
              return <polygon key={scale} points={pts} fill="none" stroke="#E2E8F0" strokeWidth="1" />;
            })}
            {RADAR_AXES.map(a => {
              const end = polarToCartesian(cx, cy, maxR, a.angleDeg);
              return <line key={a.key} x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#E2E8F0" strokeWidth="1" />;
            })}
            {/* Benchmark Norm Polygon (Dashed Slate #94A3B8, transparent fill) */}
            <polygon points={benchmarkPolygon} fill="transparent" stroke="#94A3B8" strokeWidth="1.25" strokeDasharray="4 3" />
            {/* Athlete Polygon (Crisp 1.75px #1E40AF, ultra-light fill) */}
            <polygon points={athletePolygon} fill="rgba(30, 64, 175, 0.08)" stroke="#1E40AF" strokeWidth="1.75" />
            {/* Axis Labels */}
            {RADAR_AXES.map(a => {
              const lbl = polarToCartesian(cx, cy, maxR + 18, a.angleDeg);
              const anchor = lbl.x > cx + 10 ? 'start' : lbl.x < cx - 10 ? 'end' : 'middle';
              return (
                <text key={a.key} x={lbl.x} y={lbl.y + 3} textAnchor={anchor} fill="#0F172A" fontFamily="Vazirmatn, sans-serif" fontSize="10.5" fontWeight="600">
                  {a.label}
                </text>
              );
            })}
          </svg>
        </div>

        <div className="flex items-center justify-center gap-5 text-[11px] text-[#64748B] border-t border-[#F1F5F9] pt-2.5">
          <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-[#1E40AF] inline-block" />ورزشکار</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 border-t border-dashed border-[#94A3B8] inline-block" />معیار هدف (75%)</span>
        </div>

        {/* Sleek 6px Norm Progress Bars with Vertical Target Tick */}
        <div className="space-y-3.5 pt-2">
          {domainRows.map(row => (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#0F172A]">{row.label}</span>
                <span className={`ltr-metric font-bold ${row.isRisk ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>
                  {row.score}%
                </span>
              </div>
              <div className="relative h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-visible">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${row.isRisk ? 'bg-[#DC2626]' : 'bg-[#1E40AF]'}`}
                  style={{ width: `${Math.min(100, Math.max(0, row.score))}%` }}
                />
                {/* Vertical 75% Norm Tick */}
                <span
                  className="absolute -top-0.5 bottom-0 h-2.5 w-[1.5px] bg-[#94A3B8]"
                  style={{ right: '75%' }}
                  title="آستانه هدف ۷۵٪"
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#64748B]">
                <span className="ltr-metric">{row.metaLeft}</span>
                <span className="ltr-metric">{row.metaRight}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
