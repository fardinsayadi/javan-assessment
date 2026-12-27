import React from 'react';
import { Activity, HeartPulse, ArrowLeft, UsersRound, ShieldCheck } from 'lucide-react';
import { formatPersianDate } from '../lib/formatFa';

interface DualTrackDashboardProps {
  coachName: string;
  athleteCount: number;
  rehabCount: number;
  onEnterAthletes: () => void;
  onEnterRehab: () => void;
}

export const DualTrackDashboard: React.FC<DualTrackDashboardProps> = ({
  coachName,
  athleteCount,
  rehabCount,
  onEnterAthletes,
  onEnterRehab,
}) => {
  return (
    <section className="max-w-5xl mx-auto py-4 sm:py-8 space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Minimalist Welcome Strip */}
      <div className="space-y-1.5 text-center sm:text-right">
        <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#64748B]">
          <span>{formatPersianDate()}</span>
          <span className="text-[#CBD5E1]">·</span>
          <span>
            مربی: <strong className="text-[#0F172A]">{coachName}</strong>
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] tracking-tight">
          انتخاب فضای کاری سامانه
        </h2>
        <p className="text-xs sm:text-sm text-[#475569]">
          برای شروع ارزیابی یا مدیریت پرونده‌ها، یکی از دو بخش مستقل زیر را انتخاب کنید.
        </p>
      </div>

      {/* Dual-Track 2-Card Entry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {/* Card 1: Athletes & Physical Fitness */}
        <article
          onClick={onEnterAthletes}
          role="button"
          tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEnterAthletes();
            }
          }}
          className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#1E40AF]/50 p-6 sm:p-7 shadow-xs hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-6 min-w-0"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#1E40AF] flex items-center justify-center shrink-0 group-hover:bg-[#1E40AF] group-hover:text-white transition-colors">
                <Activity className="w-6 h-6" />
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-[#0F172A] shrink-0">
                <UsersRound className="w-3.5 h-3.5 text-[#1E40AF]" />
                <span className="ltr-metric">{athleteCount}</span>
                <span className="text-[#64748B] font-medium">پرونده</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg sm:text-xl font-black text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                ورزشکاران و آمادگی جسمانی
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-6">
                ارزیابی عملکرد، غربالگری حرکتی و پایش دوره‌ای
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {['PAR-Q+', 'FMS', 'Y-Balance', 'قدرت 1RM', 'توان هوازی', 'پایش دوره‌ای'].map(tag => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-semibold text-[#475569]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onEnterAthletes();
            }}
            className="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>ورود به بخش ورزشکاران</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </article>

        {/* Card 2: Rehabilitation & Sports Injuries */}
        <article
          onClick={onEnterRehab}
          role="button"
          tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEnterRehab();
            }
          }}
          className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-emerald-500/50 p-6 sm:p-7 shadow-xs hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-6 min-w-0"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] border border-emerald-200/80 text-[#059669] flex items-center justify-center shrink-0 group-hover:bg-[#059669] group-hover:text-white transition-colors">
                <HeartPulse className="w-6 h-6" />
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-[#0F172A] shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                <span className="ltr-metric">{rehabCount}</span>
                <span className="text-[#64748B] font-medium">پرونده فعال</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg sm:text-xl font-black text-[#0F172A] group-hover:text-[#059669] transition-colors">
                بازتوانی و آسیب‌های ورزشی
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-6">
                مدیریت آسیب، فازهای بازتوانی و بازگشت به ورزش
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {['ثبت آسیب', 'فازهای بازتوانی', 'پایش درد و دامنه حرکتی', 'بازگشت به ورزش (RTP)'].map(tag => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-semibold text-[#475569]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onEnterRehab();
            }}
            className="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>ورود به بخش بازتوانی</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </article>
      </div>
    </section>
  );
};
