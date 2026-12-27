import { CalendarDays, UsersRound, Activity, ShieldCheck } from 'lucide-react';
import { formatPersianDate } from '../lib/formatFa';
import { TrafficLightStatus } from '../utils/normativeStandards';

interface DashboardHeroProps {
  coachName: string;
  athleteName: string;
  athleteCount: number;
  ageGroup: string;
  screeningStatus: TrafficLightStatus;
  screeningLabelFa: string;
}

export function DashboardHero({
  coachName,
  athleteName,
  athleteCount,
  ageGroup,
  screeningStatus,
  screeningLabelFa,
}: DashboardHeroProps) {
  const tone =
    screeningStatus === 'green'
      ? { dot: 'bg-[#059669]', pill: 'bg-[#ECFDF5] text-[#059669] border-emerald-200' }
      : screeningStatus === 'yellow'
        ? { dot: 'bg-[#D97706]', pill: 'bg-[#FFFBEB] text-[#D97706] border-amber-200' }
        : { dot: 'bg-[#DC2626]', pill: 'bg-[#FEF2F2] text-[#DC2626] border-rose-200' };

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#64748B]">
            <CalendarDays className="w-3.5 h-3.5 text-[#1E40AF]" />
            <span>{formatPersianDate()}</span>
            <span className="text-[#E2E8F0]">|</span>
            <span>مربی ارزیاب: <strong className="text-[#0F172A]">{coachName}</strong></span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-[#0F172A] tracking-tight">
            پایش عملکرد و غربالگری: {athleteName || 'ورزشکار منتخب'}
          </h2>
          <p className="text-xs text-[#64748B] max-w-xl leading-6">
            گزارش سه‌لایه بالینی بر پایه هنجارهای WHO، ACSM، NSCA/ExRx و غربالگری ریسک FMS / Y-Balance.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 w-full lg:w-auto shrink-0">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 sm:px-4 sm:py-3 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
              <UsersRound className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
              <span className="truncate">ورزشکاران</span>
            </div>
            <div className="ltr-metric text-xl sm:text-2xl font-black text-[#0F172A] mt-1">{athleteCount}</div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 sm:px-4 sm:py-3 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
              <Activity className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
              <span className="truncate">رده هنجاری</span>
            </div>
            <div className="ltr-metric text-base sm:text-lg font-black text-[#1E40AF] mt-1.5">ACSM {ageGroup}</div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 sm:px-4 sm:py-3 min-w-0 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
              <span className="truncate">غربالگری ریسک</span>
            </div>
            <div className="mt-1.5">
              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-bold ${tone.pill}`}>
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${tone.dot}`} />
                <span className="truncate">{screeningLabelFa}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
