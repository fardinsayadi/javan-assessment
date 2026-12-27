import React from 'react';
import { Activity, FileText, ShieldAlert, ShieldCheck, Gauge, HeartPulse } from 'lucide-react';
import { AthleteData, CalculatedMetrics } from '../types/fitness';
import { calculateFms } from '../utils/fms';
import { calculateYBalanceMetrics, extractYBalanceFromAthlete } from '../utils/yBalance';

interface BiomechanicsSummaryProps {
  athlete: AthleteData;
  metrics: CalculatedMetrics;
  onChange: (updated: Partial<AthleteData>) => void;
  onExportPdf?: () => void;
}

export const BiomechanicsSummary: React.FC<BiomechanicsSummaryProps> = ({
  athlete,
  metrics,
  onChange,
  onExportPdf,
}) => {
  const fms = calculateFms(athlete.fms || {});
  const ybt = calculateYBalanceMetrics(extractYBalanceFromAthlete(athlete));
  const symLeft = athlete.imu?.gaitSymmetryLeft ?? 50;
  const symRight = Number((100 - symLeft).toFixed(1));

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[#1E40AF] flex items-center justify-center shrink-0">
            <Gauge className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-black text-[#0F172A]">تقارن اندام و شاخص‌های بیومکانیکی (سنسور IMU Gait Pro)</h2>
            <p className="text-xs text-[#475569] mt-0.5">
              ثبت و تحلیل داده‌های سنسور Gait Pro، تقارن گام و فرود، توان واکنشی (RSI) و پایش بار/ریکاوری
            </p>
          </div>
        </div>
        {onExportPdf && (
          <button
            type="button"
            onClick={onExportPdf}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-bold text-[#1E40AF] cursor-pointer shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>خروجی PDF این بخش</span>
          </button>
        )}
      </div>

      {/* Unified Biomechanics Snapshot KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-[#475569]">امتیاز سنسور Gait Pro</div>
          <div className="ltr-metric text-2xl font-black text-[#1E40AF] mt-1">
            {metrics.imuHasData ? `${metrics.imuScore}/100` : '--'}
          </div>
          <div className="text-[11px] text-[#475569] mt-0.5">{metrics.imuRatingLabelFa}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-[#475569]">اختلاف تقارن Gait Pro</div>
          <div className={`ltr-metric text-2xl font-black mt-1 ${metrics.imuHasAsymmetryRisk ? 'text-[#EF4444]' : 'text-[#10B981]'}`}>
            {metrics.imuSymmetryDiff}%
          </div>
          <div className="text-[11px] text-[#475569] mt-0.5">آستانه هشدار: <span className="ltr-metric">&gt; 10%</span></div>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-[#475569]">ارزیابی حرکتی FMS</div>
          <div className="ltr-metric text-2xl font-black text-[#0F172A] mt-1">
            {fms.total === null ? '--' : `${fms.total}/21`}
          </div>
          <div className="text-[11px] text-[#475569] mt-0.5">{fms.statusLabel}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-[#475569]">تعادل پویا Y-Balance</div>
          <div className="ltr-metric text-2xl font-black text-[#3B82F6] mt-1">{ybt.averageCompositePct}%</div>
          <div className="text-[11px] text-[#475569] mt-0.5">اختلاف قدامی: <span className="ltr-metric">{ybt.anteriorAsymmetryCm} cm</span></div>
        </div>
      </div>

      {/* Gait Pro IMU Sensor Form + Split Symmetry Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
            <Activity className="w-4 h-4 text-[#1E40AF]" />
            <h3 className="text-sm font-bold text-[#0F172A]">ورودی داده‌های سنسور IMU (Gait Pro)</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-[#475569] mb-1">ارتفاع پرش عمودی (cm)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={athlete.imu?.jumpHeightCm || ''}
                onChange={e => onChange({ imu: { ...(athlete.imu || {}), jumpHeightCm: Number(e.target.value) } })}
                placeholder="مثلاً 44"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] mb-1">زمان تماس با زمین GCT (ms)</label>
              <input
                type="number"
                min="0"
                value={athlete.imu?.gctMs || ''}
                onChange={e => onChange({ imu: { ...(athlete.imu || {}), gctMs: Number(e.target.value) } })}
                placeholder="مثلاً 190"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] mb-1">شاخص قدرت واکنشی (RSI)</label>
              <input
                type="number"
                step="0.05"
                min="0"
                value={athlete.imu?.rsi || ''}
                onChange={e => onChange({ imu: { ...(athlete.imu || {}), rsi: Number(e.target.value) } })}
                placeholder="مثلاً 1.95"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] mb-1">سهم اندام چپ در تقارن (%)</label>
              <input
                type="number"
                step="0.1"
                min="30"
                max="70"
                value={symLeft}
                onChange={e => onChange({ imu: { ...(athlete.imu || {}), gaitSymmetryLeft: Number(e.target.value) } })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] mb-1">سرعت اوج حرکت (m/s)</label>
              <input
                type="number"
                step="0.05"
                min="0"
                value={athlete.imu?.peakVelocityMs || ''}
                onChange={e => onChange({ imu: { ...(athlete.imu || {}), peakVelocityMs: Number(e.target.value) } })}
                placeholder="مثلاً 1.35"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0F172A]">شاخص تعادل مرکزی گام و فرود (0% تعادل ایده‌آل)</span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                metrics.imuHasAsymmetryRisk
                  ? 'bg-[#FEF2F2] text-[#DC2626] border-rose-200'
                  : 'bg-[#ECFDF5] text-[#059669] border-emerald-200'
              }`}>
                {metrics.imuHasAsymmetryRisk ? <ShieldAlert className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>{metrics.imuHasAsymmetryRisk ? `عدم تقارن ${metrics.imuSymmetryDiff}%` : 'متعادل'}</span>
              </span>
            </div>
            <div className="relative w-full h-1.5 rounded-full bg-[#F1F5F9]" dir="ltr">
              <span className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 h-3 w-[1.5px] bg-[#94A3B8] z-10" />
              <div
                className={`absolute top-0 h-full rounded-full transition-all duration-300 ${
                  metrics.imuHasAsymmetryRisk ? 'bg-[#DC2626]' : 'bg-[#1E40AF]'
                }`}
                style={
                  symRight >= symLeft
                    ? { left: '50%', width: `${Math.min(50, (metrics.imuSymmetryDiff / 20) * 50)}%` }
                    : { right: '50%', width: `${Math.min(50, (metrics.imuSymmetryDiff / 20) * 50)}%` }
                }
              />
            </div>
            <div className="flex justify-between text-[10px] text-[#64748B]">
              <span>اندام چپ: <strong className="ltr-metric text-[#0F172A]">{symLeft}%</strong></span>
              <span>اندام راست: <strong className="ltr-metric text-[#0F172A]">{symRight}%</strong></span>
            </div>
          </div>
        </div>

        {/* Recovery, Workload & Rehab Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
            <HeartPulse className="w-4 h-4 text-[#1E40AF]" />
            <h3 className="text-sm font-bold text-[#0F172A]">پایش ریکاوری، بار تمرین (ACWR) و بازتوانی</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#475569] mb-1">HRV (ms)</label>
              <input
                type="number"
                min="0"
                value={athlete.recovery?.hrvMs || ''}
                onChange={e => onChange({ recovery: { ...(athlete.recovery || {}), hrvMs: Number(e.target.value) } })}
                placeholder="مثلاً 80"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] mb-1">ضربان استراحت (bpm)</label>
              <input
                type="number"
                min="0"
                value={athlete.recovery?.restingHeartRate || ''}
                onChange={e => onChange({ recovery: { ...(athlete.recovery || {}), restingHeartRate: Number(e.target.value) } })}
                placeholder="مثلاً 52"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] mb-1">امتیاز خواب (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={athlete.recovery?.sleepScore || ''}
                onChange={e => onChange({ recovery: { ...(athlete.recovery || {}), sleepScore: Number(e.target.value) } })}
                placeholder="مثلاً 85"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] mb-1">نسبت بار ACWR</label>
              <input
                type="number"
                step="0.05"
                min="0"
                value={athlete.recovery?.acwr || ''}
                onChange={e => onChange({ recovery: { ...(athlete.recovery || {}), acwr: Number(e.target.value) } })}
                placeholder="0.8 - 1.3"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
            <div>
              <label className="block font-semibold text-[#475569] mb-1">مرحله بازتوانی (در صورت آسیب)</label>
              <input
                type="text"
                value={athlete.recovery?.rehabStage || ''}
                onChange={e => onChange({ recovery: { ...(athlete.recovery || {}), rehabStage: e.target.value } })}
                placeholder="مثلاً فاز ۳: تمرین با بار کنترل‌شده"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#475569] mb-1">درصد مجوز بازگشت به ورزش (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={athlete.recovery?.clearancePct ?? 100}
                onChange={e => onChange({ recovery: { ...(athlete.recovery || {}), clearancePct: Number(e.target.value) } })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
