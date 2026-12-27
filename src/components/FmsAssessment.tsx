import {CheckCircle2, ClipboardCheck, FileText, Info, Lightbulb, ShieldAlert} from 'lucide-react';
import {AthleteData, FmsAssessment as FmsData, FmsScore} from '../types/fitness';
import {analyzeFms, calculateFms} from '../utils/fms';
import {toPersianDigits} from '../lib/formatFa';

interface Props {
  athlete: AthleteData;
  onChange: (updated: Partial<AthleteData>) => void;
  onExportPdf?: () => void;
}

type ScoreKey = Exclude<keyof FmsData, `${string}Pain` | 'notes'>;

const movements: Array<{
  title: string;
  description: string;
  single?: ScoreKey;
  right?: ScoreKey;
  left?: ScoreKey;
}> = [
  {title: 'Deep Squat', description: 'تحرک مچ، زانو، لگن و کنترل تنه', single: 'deepSquat'},
  {title: 'Hurdle Step', description: 'کنترل تک‌پا و مکانیک گام', right: 'hurdleStepRight', left: 'hurdleStepLeft'},
  {title: 'Inline Lunge', description: 'تحرک و ثبات در الگوی قیچی', right: 'inlineLungeRight', left: 'inlineLungeLeft'},
  {title: 'Shoulder Mobility', description: 'دامنه حرکتی متقارن کمربند شانه‌ای', right: 'shoulderMobilityRight', left: 'shoulderMobilityLeft'},
  {title: 'Active Straight Leg Raise', description: 'تحرک فعال همسترینگ و کنترل لگن', right: 'activeStraightLegRaiseRight', left: 'activeStraightLegRaiseLeft'},
  {title: 'Trunk Stability Push-Up', description: 'پایداری تنه در صفحه ساجیتال', single: 'trunkStabilityPushUp'},
  {title: 'Rotary Stability', description: 'کنترل چندصفحه‌ای و هماهنگی تنه', right: 'rotaryStabilityRight', left: 'rotaryStabilityLeft'},
];

function ScorePicker({value, onChange, label}: {value?: FmsScore; onChange: (score: FmsScore) => void; label: string}) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <span className="w-8 text-xs font-bold text-slate-500">{label}</span>
      {([0, 1, 2, 3] as FmsScore[]).map(score => (
        <button key={score} type="button" onClick={() => onChange(score)} aria-pressed={value === score}
          className={`w-10 h-10 rounded-xl border text-sm font-black transition-all ${value === score ? score === 0 ? 'bg-rose-600 text-white border-rose-600' : 'bg-[#172033] text-white border-[#172033]' : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'}`}>
          {toPersianDigits(score)}
        </button>
      ))}
    </div>
  );
}

export function FmsAssessment({athlete, onChange, onExportPdf}: Props) {
  const fms = athlete.fms || {};
  const result = calculateFms(fms);
  const analysis = analyzeFms(fms);
  const setField = <K extends keyof FmsData>(key: K, value: FmsData[K]) => onChange({fms: {...fms, [key]: value}});
  const statusClass = result.status === 'pain'
    ? 'bg-[#FEF2F2] text-[#DC2626] border-rose-200'
    : result.status === 'good'
      ? 'bg-[#ECFDF5] text-[#059669] border-emerald-200'
      : 'bg-[#FFFBEB] text-[#D97706] border-amber-200';
  const analysisView = {
    incomplete: {label: 'نیازمند تکمیل', panel: 'border-[#E2E8F0]', header: 'bg-[#F8FAFC] text-[#0F172A] border-b border-[#E2E8F0]', badge: 'bg-white text-[#64748B] border-[#E2E8F0]'},
    medical: {label: 'اولویت ارجاع تخصصی', panel: 'border-rose-200', header: 'bg-[#FEF2F2] text-[#DC2626] border-b border-rose-200', badge: 'bg-white text-[#DC2626] border-rose-200'},
    restricted: {label: 'اولویت اصلاحی بالا', panel: 'border-amber-200', header: 'bg-[#FFFBEB] text-[#D97706] border-b border-amber-200', badge: 'bg-white text-[#D97706] border-amber-200'},
    caution: {label: 'نیازمند توجه', panel: 'border-amber-200', header: 'bg-[#FFFBEB] text-[#D97706] border-b border-amber-200', badge: 'bg-white text-[#D97706] border-amber-200'},
    ready: {label: 'قابل‌قبول', panel: 'border-[#E2E8F0]', header: 'bg-[#ECFDF5] text-[#059669] border-b border-emerald-200', badge: 'bg-white text-[#059669] border-emerald-200'},
  }[analysis.level];

  const fmsPct = result.total !== null ? Math.round((result.total / 21) * 100) : 0;

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-[#E2E8F0] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1E40AF]/10 border border-[#1E40AF]/20 text-[#1E40AF] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#0F172A]">غربالگری حرکتی عملکردی (FMS)</h2>
              <p className="text-xs text-[#64748B] mt-0.5">هفت الگوی پایه، کیفیت حرکت، تقارن و تست‌های پاک‌سازی درد</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onExportPdf && (
              <button
                type="button"
                onClick={onExportPdf}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#1E40AF] text-xs font-bold transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>خروجی PDF این بخش</span>
              </button>
            )}
            <div className="text-left">
              <strong className="ltr-metric text-2xl font-black text-[#0F172A]">
                {result.total === null ? '--' : `${result.total} / 21`}
              </strong>
            </div>
            <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${statusClass}`}>{result.statusLabel}</span>
          </div>
        </div>

        {/* Sleek 6px FMS Score Bar with 14/21 (66.7%) Risk Cutoff Tick */}
        <div className="space-y-1">
          <div className="relative h-1.5 w-full bg-[#F1F5F9] rounded-full">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                result.hasPain || (result.total !== null && result.total <= 14) ? 'bg-[#DC2626]' : 'bg-[#1E40AF]'
              }`}
              style={{ width: `${fmsPct}%` }}
            />
            <span className="absolute -top-0.5 h-2.5 w-[1.5px] bg-[#94A3B8]" style={{ right: '66.7%' }} title="آستانه ۱۴ از ۲۱" />
          </div>
          <div className="flex justify-between text-[10px] text-[#64748B]">
            <span>آستانه استاندارد: <strong className="ltr-metric">14 / 21</strong></span>
            <span>تکمیل‌شده: <strong className="ltr-metric">{Object.values(result.finalScores).filter(v => v !== null).length} / 7</strong></span>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-4">
        <div className="grid gap-3">
          {movements.map((movement, index) => (
            <div key={movement.title} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="flex-1 min-w-0"><p className="font-black text-sm text-slate-900"><span>{toPersianDigits(index + 1)}.</span> <span dir="ltr">{movement.title}</span></p><p className="text-xs text-slate-500 mt-1">{movement.description}</p></div>
              <div className="flex flex-col sm:flex-row gap-2">
                {movement.single && <ScorePicker label="امتیاز" value={fms[movement.single] as FmsScore | undefined} onChange={score => setField(movement.single!, score)} />}
                {movement.right && <ScorePicker label="راست" value={fms[movement.right] as FmsScore | undefined} onChange={score => setField(movement.right!, score)} />}
                {movement.left && <ScorePicker label="چپ" value={fms[movement.left] as FmsScore | undefined} onChange={score => setField(movement.left!, score)} />}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
          <div className="flex items-center gap-2 mb-3"><ShieldAlert className="w-4 h-4 text-rose-600" /><h3 className="font-black text-sm">تست‌های پاک‌سازی درد</h3></div>
          <div className="grid sm:grid-cols-2 gap-2">
            {([
              ['shoulderClearingRightPain', 'درد شانه راست'],
              ['shoulderClearingLeftPain', 'درد شانه چپ'],
              ['extensionClearingPain', 'درد در بازکردن ستون فقرات'],
              ['flexionClearingPain', 'درد در خم‌کردن ستون فقرات'],
            ] as const).map(([key, label]) => (
              <label key={key} className="min-h-11 flex items-center gap-2 rounded-xl border border-rose-100 bg-white px-3 cursor-pointer">
                <input type="checkbox" checked={Boolean(fms[key])} onChange={event => setField(key, event.target.checked)} className="w-4 h-4 accent-rose-600" />
                <span className="text-sm font-bold text-slate-700">{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className={`rounded-2xl border bg-white overflow-hidden ${analysisView.panel}`} aria-live="polite">
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 ${analysisView.header}`}>
            <div className="flex items-center gap-2.5">
              {analysis.level === 'medical' ? <ShieldAlert className="w-5 h-5 shrink-0" /> : analysis.level === 'ready' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <Lightbulb className="w-5 h-5 shrink-0" />}
              <div>
                <h3 className="text-base font-black">تحلیل FMS</h3>
                <p className="text-sm opacity-80 mt-0.5">نتیجه قابل اقدام برای برنامه‌ریزی مربی</p>
              </div>
            </div>
            <span className={`self-start sm:self-auto px-3 py-1.5 rounded-xl border text-sm font-black ${analysisView.badge}`}>{analysisView.label}</span>
          </div>
          <div className="p-4 sm:p-5 space-y-5">
            <div className="grid lg:grid-cols-[1fr_230px] gap-4 items-stretch">
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
                <strong className="block text-base text-slate-950 leading-7">{analysis.headline}</strong>
                <p className="text-sm leading-7 text-slate-600 mt-1">{analysis.summary}</p>
              </div>
              <div className="rounded-2xl bg-[#172033] text-white p-4 flex flex-col justify-center">
                <span className="text-sm text-slate-300">حرکت با بالاترین اولویت</span>
                <strong dir="ltr" className="text-left text-base leading-7 mt-1 text-orange-300">
                  {analysis.priorityMovement || 'No priority pattern'}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-xl border border-slate-200 p-3 text-center"><span className="block text-xs sm:text-sm text-slate-500">امتیاز کل</span><strong className="block text-lg text-slate-900 mt-1">{result.total === null ? '—' : toPersianDigits(result.total)}<small className="text-xs text-slate-400"> / ۲۱</small></strong></div>
              <div className="rounded-xl border border-slate-200 p-3 text-center"><span className="block text-xs sm:text-sm text-slate-500">عدم‌تقارن</span><strong className="block text-lg text-slate-900 mt-1">{toPersianDigits(result.asymmetryCount)}</strong></div>
              <div className="rounded-xl border border-slate-200 p-3 text-center"><span className="block text-xs sm:text-sm text-slate-500">امتیاز ۱</span><strong className="block text-lg text-slate-900 mt-1">{toPersianDigits(result.limitedPatternCount)}</strong></div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200 p-4">
                <strong className="text-sm text-slate-900">چرا این نتیجه ثبت شد؟</strong>
                <div className="mt-3 space-y-2">
                  {analysis.findings.map(item => (
                    <div key={item} className="flex items-start gap-2 text-sm leading-6 text-slate-600">
                      <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0 mt-2" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-orange-50/60 border border-orange-200 p-4">
                <strong className="text-sm text-slate-900">اقدام بعدی مربی</strong>
                <ol className="mt-3 space-y-3">
                  {analysis.actions.map((item, index) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm leading-6 text-slate-700">
                      <span className="w-6 h-6 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center text-xs font-black shrink-0">{toPersianDigits(index + 1)}</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            {result.total !== null && result.total <= 14 && (
              <p className="flex items-start gap-2 text-xs sm:text-sm leading-6 text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3"><Info className="w-4 h-4 shrink-0 mt-1" />امتیاز کل ۱۴ یا کمتر ثبت شده است؛ این فقط یک پرچم غربالگری تاریخی است و به‌تنهایی پیش‌بینی یا تشخیص آسیب محسوب نمی‌شود.</p>
            )}
          </div>
        </div>

        <label className="block text-sm font-bold text-slate-700">یادداشت مربی
          <textarea value={fms.notes || ''} onChange={event => setField('notes', event.target.value)} rows={3} className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-normal outline-none focus:border-[#FF6B00]" placeholder="مشاهدات مربوط به کیفیت حرکت، درد یا اولویت تمرین اصلاحی..." />
        </label>
        <p className="flex items-start gap-2 text-xs leading-5 text-slate-500"><Info className="w-4 h-4 shrink-0 mt-0.5" />FMS ابزار غربالگری حرکت است، نه ابزار تشخیص پزشکی. ثبت درد نیازمند توقف و ارجاع برای ارزیابی تخصصی است.</p>
      </div>
    </section>
  );
}
