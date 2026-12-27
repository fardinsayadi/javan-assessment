import React, { useEffect, useState } from 'react';
import {
  Compass,
  Save,
  FileText,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Info,
  CheckCircle2,
  History,
} from 'lucide-react';
import { AthleteData } from '../types/fitness';
import { calculateYBalanceMetrics, extractYBalanceFromAthlete } from '../utils/yBalance';
import { fetchYBalanceAssessments, saveYBalanceAssessment, YBalanceServerRecord } from '../lib/api';
import { formatPersianDate } from '../lib/formatFa';

interface YBalanceAssessmentProps {
  athlete: AthleteData;
  onChange: (updated: Partial<AthleteData>) => void;
  onInspectFormula?: (formulaName: string) => void;
  onExportPdf?: () => void;
}

export const YBalanceAssessment: React.FC<YBalanceAssessmentProps> = ({
  athlete,
  onChange,
  onInspectFormula,
  onExportPdf,
}) => {
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [history, setHistory] = useState<YBalanceServerRecord[]>([]);

  const yData = extractYBalanceFromAthlete(athlete);
  const yMetrics = calculateYBalanceMetrics(yData);

  useEffect(() => {
    let active = true;
    fetchYBalanceAssessments(athlete.id)
      .then(list => {
        if (active) setHistory(list);
      })
      .catch(() => {
        if (active) setHistory([]);
      });
    return () => {
      active = false;
    };
  }, [athlete.id]);

  const handleSaveToServer = async () => {
    setSaving(true);
    setToast(null);
    try {
      const saved = await saveYBalanceAssessment({
        athleteId: athlete.id,
        date: athlete.date,
        limbLengthRightCm: yData.limbLengthRightCm,
        limbLengthLeftCm: yData.limbLengthLeftCm,
        anteriorRightCm: yData.anteriorRightCm,
        anteriorLeftCm: yData.anteriorLeftCm,
        posteromedialRightCm: yData.posteromedialRightCm,
        posteromedialLeftCm: yData.posteromedialLeftCm,
        posterolateralRightCm: yData.posterolateralRightCm,
        posterolateralLeftCm: yData.posterolateralLeftCm,
        notes,
      });
      setHistory(prev => [saved, ...prev]);
      setNotes('');
      setToast({ type: 'success', message: 'ارزیابی Y-Balance با موفقیت در پایگاه داده ذخیره شد.' });
      window.setTimeout(() => setToast(null), 3500);
    } catch (err) {
      setToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'ذخیره آزمون Y-Balance ناموفق بود.',
      });
    } finally {
      setSaving(false);
    }
  };

  const statusMeta = {
    optimal: {
      badge: 'bg-emerald-50 text-[#047857] border-emerald-200',
      icon: ShieldCheck,
    },
    warning: {
      badge: 'bg-amber-50 text-[#B45309] border-amber-200',
      icon: AlertTriangle,
    },
    risk: {
      badge: 'bg-rose-50 text-[#B91C1C] border-rose-200',
      icon: ShieldAlert,
    },
  }[yMetrics.status];
  const StatusIcon = statusMeta.icon;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1E40AF]/10 border border-[#1E40AF]/20 text-[#1E40AF] flex items-center justify-center shrink-0">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-black text-[#0F172A]">تست تعادل پویا و تقارن اندام تحتانی (Y-Balance Test)</h2>
            <p className="text-xs text-[#475569] mt-0.5">
              محاسبه دقیق امتیاز ترکیبی اندام راست و چپ، اختلاف دسترسی قدامی (آستانه ۴ سانتی‌متر) و پایش ریسک آسیب
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onInspectFormula && (
            <button
              type="button"
              onClick={() => onInspectFormula('Y-Balance')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-bold text-[#475569] cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-[#1E40AF]" />
              <span>فرمول محاسبه</span>
            </button>
          )}
          {onExportPdf && (
            <button
              type="button"
              onClick={onExportPdf}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-bold text-[#1E40AF] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>خروجی PDF این بخش</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveToServer}
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'در حال ثبت...' : 'ثبت رکورد Y-Balance'}</span>
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* 4 Live KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-[#475569]">امتیاز ترکیبی پای راست</div>
          <div className="ltr-metric text-2xl font-black text-[#1E40AF] mt-1">{yMetrics.compositeRightPct}%</div>
          <div className="text-[11px] text-[#475569] mt-0.5">هدف استاندارد: <span className="ltr-metric">&ge; 94%</span></div>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-[#475569]">امتیاز ترکیبی پای چپ</div>
          <div className="ltr-metric text-2xl font-black text-[#3B82F6] mt-1">{yMetrics.compositeLeftPct}%</div>
          <div className="text-[11px] text-[#475569] mt-0.5">هدف استاندارد: <span className="ltr-metric">&ge; 94%</span></div>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-[#475569]">اختلاف قدامی (Anterior)</div>
          <div className={`ltr-metric text-2xl font-black mt-1 ${yMetrics.anteriorAsymmetryCm >= 4 ? 'text-[#EF4444]' : 'text-[#10B981]'}`}>
            {yMetrics.anteriorAsymmetryCm} cm
          </div>
          <div className="text-[11px] text-[#475569] mt-0.5">آستانه هشدار: <span className="ltr-metric">&ge; 4.0 cm</span></div>
        </div>
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 shadow-xs flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-[#475569]">وضعیت ریسک آسیب</div>
          <div className="mt-2">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${statusMeta.badge}`}>
              <StatusIcon className="w-4 h-4" />
              <span>{yMetrics.statusLabelFa}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Inputs (7 cols) + Visual Symmetry & Risk Flags (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs space-y-5 text-xs">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A] mb-3">۱. طول اندام تحتانی (ASIS تا قوزک داخلی — سانتی‌متر)</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-[#475569] mb-1">طول پای راست (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  min="40"
                  max="140"
                  value={athlete.limbLengthRight}
                  onChange={e => onChange({ limbLengthRight: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#475569] mb-1">طول پای چپ (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  min="40"
                  max="140"
                  value={athlete.limbLengthLeft}
                  onChange={e => onChange({ limbLengthLeft: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white ltr-metric font-bold"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-4 space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A]">۲. فاصله دسترسی در سه جهت (سانتی‌متر)</h3>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 items-center font-semibold text-[#475569] text-[11px]">
              <span className="min-w-0 truncate">جهت دسترسی</span>
              <span className="text-center min-w-0">پای راست (cm)</span>
              <span className="text-center min-w-0">پای چپ (cm)</span>
            </div>

            {([
              ['قدامی (Anterior)', 'anteriorRight', 'anteriorLeft'],
              ['خلفی-داخلی (Posteromedial)', 'posteromedialRight', 'posteromedialLeft'],
              ['خلفی-خارجی (Posterolateral)', 'posterolateralRight', 'posterolateralLeft'],
            ] as const).map(([label, rightKey, leftKey]) => (
              <div key={rightKey} className="grid grid-cols-3 gap-2 sm:gap-3 items-center">
                <span className="font-bold text-[#0F172A] text-[11px] sm:text-xs min-w-0 break-words">{label}</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="180"
                  value={athlete[rightKey]}
                  onChange={e => onChange({ [rightKey]: Number(e.target.value) })}
                  className="w-full min-w-0 min-h-10 px-2 sm:px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-center ltr-metric font-bold"
                />
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="180"
                  value={athlete[leftKey]}
                  onChange={e => onChange({ [leftKey]: Number(e.target.value) })}
                  className="w-full min-w-0 min-h-10 px-2 sm:px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-center ltr-metric font-bold"
                />
              </div>
            ))}
          </div>

          <div className="border-t border-[#E2E8F0] pt-4">
            <label className="block font-semibold text-[#475569] mb-1">یادداشت مربی برای ثبت در تاریخچه Y-Balance</label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="ملاحظات تعادل مچ پا، زانو یا کنترل لگن..."
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-xs"
            />
          </div>
        </div>

        {/* Centerline Balance Indicators & Flags */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <h3 className="text-sm font-bold text-[#0F172A]">شاخص تعادل مرکزی (چپ در برابر راست)</h3>
            <span className="ltr-metric text-[10px] text-[#64748B]">0% مرکز تعادل</span>
          </div>

          {([
            ['قدامی (Anterior)', yData.anteriorRightCm, yData.anteriorLeftCm, yMetrics.anteriorAsymmetryCm, 4],
            ['خلفی-داخلی (PM)', yData.posteromedialRightCm, yData.posteromedialLeftCm, yMetrics.posteromedialAsymmetryCm, 6],
            ['خلفی-خارجی (PL)', yData.posterolateralRightCm, yData.posterolateralLeftCm, yMetrics.posterolateralAsymmetryCm, 6],
          ] as const).map(([label, r, l, diff, riskCutoff]) => {
            const signedDiff = r - l; // positive -> right greater, negative -> left greater
            const devPct = Math.min(50, (Math.abs(signedDiff) / (riskCutoff * 2)) * 50);
            const isAlert = diff >= riskCutoff;
            return (
              <div key={label} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F172A]">{label}</span>
                  <span className={`ltr-metric text-[11px] font-bold px-2 py-0.5 rounded-md ${
                    isAlert ? 'bg-[#FEF2F2] text-[#DC2626]' : 'text-[#0F172A]'
                  }`}>
                    Δ {diff} cm
                  </span>
                </div>
                <div className="relative w-full h-1.5 rounded-full bg-[#F1F5F9]" dir="ltr">
                  {/* Center 0% Tick */}
                  <span className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 h-3 w-[1.5px] bg-[#94A3B8] z-10" />
                  {/* Deviation Bar from Center */}
                  <div
                    className={`absolute top-0 h-full rounded-full transition-all duration-300 ${isAlert ? 'bg-[#DC2626]' : 'bg-[#1E40AF]'}`}
                    style={
                      signedDiff >= 0
                        ? { left: '50%', width: `${devPct}%` }
                        : { right: '50%', width: `${devPct}%` }
                    }
                  />
                </div>
                <div className="flex justify-between text-[10px] text-[#64748B]">
                  <span>راست: <strong className="ltr-metric text-[#0F172A]">{r} cm</strong></span>
                  <span>چپ: <strong className="ltr-metric text-[#0F172A]">{l} cm</strong></span>
                </div>
              </div>
            );
          })}

          {/* Risk Flags */}
          <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
            <div className="font-bold text-[#0F172A]">پرچم‌های تشخیصی Y-Balance:</div>
            {yMetrics.flags.length === 0 ? (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                هیچ عدم تقارن پرخطری شناسایی نشد؛ تعادل پویا در محدوده استاندارد است.
              </div>
            ) : (
              yMetrics.flags.map((flag, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-medium">
                  {flag}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Saved Y-Balance History from MySQL */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center gap-2 text-xs font-bold text-[#0F172A]">
            <History className="w-4 h-4 text-[#1E40AF]" />
            <span>سوابق ثبت‌شده Y-Balance در پایگاه داده ({history.length})</span>
          </div>
          <div className="w-full overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[600px] text-right text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                <tr>
                  <th className="py-2.5 px-4">تاریخ</th>
                  <th className="py-2.5 px-3">کامپوزیت راست</th>
                  <th className="py-2.5 px-3">کامپوزیت چپ</th>
                  <th className="py-2.5 px-3">اختلاف قدامی</th>
                  <th className="py-2.5 px-3">سطح ریسک</th>
                  <th className="py-2.5 px-4">یادداشت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {history.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 text-[#475569]">{formatPersianDate(item.date || item.createdAt)}</td>
                    <td className="py-2.5 px-3"><span className="ltr-metric font-bold text-[#1E40AF]">{item.compositeRightPct}%</span></td>
                    <td className="py-2.5 px-3"><span className="ltr-metric font-bold text-[#3B82F6]">{item.compositeLeftPct}%</span></td>
                    <td className="py-2.5 px-3"><span className="ltr-metric font-bold">{item.anteriorAsymmetryCm} cm</span></td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        item.riskLevel === 'RED'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : item.riskLevel === 'YELLOW'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {item.riskLevel === 'RED' ? 'پرخطر' : item.riskLevel === 'YELLOW' ? 'احتیاط' : 'مطلوب'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#475569]">{item.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
