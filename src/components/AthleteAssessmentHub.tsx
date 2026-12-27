import React, { useMemo } from 'react';
import { AthleteData } from '../types/fitness';
import { calculateFms } from '../utils/fms';
import { calculateYBalanceMetrics, extractYBalanceFromAthlete } from '../utils/yBalance';
import { formatPersianDate, toPersianDigits } from '../lib/formatFa';
import { summarizePosturalAssessment } from './PosturalAssessmentForm';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Dumbbell,
  History,
  AlertTriangle,
  PersonStanding,
  User,
} from 'lucide-react';

export type AssessmentModuleKey = 'fitness' | 'fms' | 'ybalance' | 'posture' | 'periodic';

interface AthleteAssessmentHubProps {
  athlete: AthleteData;
  onBackToList: () => void;
  onSelectModule: (module: AssessmentModuleKey) => void;
}

export const AthleteAssessmentHub: React.FC<AthleteAssessmentHubProps> = ({
  athlete,
  onBackToList,
  onSelectModule,
}) => {
  // 1. Fitness & Performance status
  const hasFitnessData = useMemo(() => {
    return (
      (athlete.height || 0) > 0 ||
      (athlete.weight || 0) > 0 ||
      (athlete.pushUps || 0) > 0 ||
      (athlete.curlsUp || 0) > 0 ||
      (athlete.threeRmWeight || 0) > 0 ||
      (athlete.cindyRounds || 0) > 0 ||
      (athlete.cindyExtraReps || 0) > 0
    );
  }, [athlete]);

  // 2. FMS status
  const fmsSummary = useMemo(() => {
    const fms = athlete.fms;
    const result = calculateFms(fms);
    const recordedCount = Object.values(result.finalScores).filter(score => score !== null).length;
    const hasAnyRawField = Boolean(
      fms &&
        Object.entries(fms).some(([key, value]) => {
          if (key === 'notes') return Boolean(typeof value === 'string' && value.trim());
          return value !== undefined && value !== false;
        })
    );
    const hasData = recordedCount > 0 || hasAnyRawField;
    return { result, recordedCount, hasData };
  }, [athlete.fms]);

  // 3. Y-Balance status
  const yBalanceSummary = useMemo(() => {
    const hasData =
      (athlete.anteriorRight || 0) > 0 ||
      (athlete.anteriorLeft || 0) > 0 ||
      (athlete.posteromedialRight || 0) > 0 ||
      (athlete.posteromedialLeft || 0) > 0 ||
      (athlete.posterolateralRight || 0) > 0 ||
      (athlete.posterolateralLeft || 0) > 0;

    if (!hasData) {
      return { hasData: false as const, metrics: null };
    }
    const metrics = calculateYBalanceMetrics(extractYBalanceFromAthlete(athlete));
    return { hasData: true as const, metrics };
  }, [athlete]);

  // 4. Postural Assessment status
  const postureSummary = useMemo(() => summarizePosturalAssessment(athlete.posture), [athlete.posture]);

  // 5. Periodic Monitoring status
  const periodicSummary = useMemo(() => {
    const historyCount = athlete.history?.length || 0;
    const hasCurrentAny = hasFitnessData || fmsSummary.hasData || yBalanceSummary.hasData;
    const totalSessions = historyCount + (hasCurrentAny ? 1 : 0);
    return {
      totalSessions,
      hasEnoughForCompare: totalSessions >= 2,
    };
  }, [athlete.history, hasFitnessData, fmsSummary.hasData, yBalanceSummary.hasData]);

  return (
    <section className="space-y-5 animate-fadeIn min-w-0">
      {/* Simple Athlete Header + Subtle Back Link */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {athlete.profileImage ? (
            <img
              src={athlete.profileImage}
              alt={athlete.name}
              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#E2E8F0]"
            />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-[#1E40AF] flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-[#0F172A] truncate">
              {athlete.name || 'بدون نام'}
            </h2>
            <div className="flex items-center flex-wrap gap-2 text-xs text-[#64748B] mt-0.5">
              <span>{toPersianDigits(athlete.age)} سال</span>
              <span className="text-[#CBD5E1]">·</span>
              <span>{athlete.gender === 'female' ? 'زن' : 'مرد'}</span>
              {athlete.sportRole && (
                <>
                  <span className="text-[#CBD5E1]">·</span>
                  <span className="truncate">{athlete.sportRole}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToList}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E40AF] hover:text-[#1E3A8A] hover:bg-blue-50/70 px-3 py-2 rounded-xl transition-colors cursor-pointer self-start sm:self-auto shrink-0"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>بازگشت به لیست ورزشکاران</span>
        </button>
      </div>

      {/* 4 Assessment & Monitoring Selector Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Physical Fitness & Performance */}
        <article
          role="button"
          tabIndex={0}
          onClick={() => onSelectModule('fitness')}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectModule('fitness');
            }
          }}
          className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#1E40AF]/50 p-5 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-[#1E40AF] flex items-center justify-center shrink-0 group-hover:bg-[#1E40AF] group-hover:text-white transition-colors">
                <Dumbbell className="w-5 h-5" />
              </div>

              {hasFitnessData ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-[#059669] text-[11px] font-bold">
                  <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                  <span>آخرین ثبت: {formatPersianDate(athlete.date)}</span>
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] text-[11px] font-bold">
                  ثبت‌نشده
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-black text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                آمادگی جسمانی و عملکردی
              </h3>
              <p className="text-xs text-[#64748B] leading-5">
                مشخصات، استقامت، قدرت و توان کاری (Cindy)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onSelectModule('fitness');
            }}
            className={`w-full min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              hasFitnessData
                ? 'bg-[#F8FAFC] hover:bg-blue-50 border border-[#E2E8F0] hover:border-blue-200 text-[#1E40AF]'
                : 'bg-[#1E40AF] hover:bg-[#1E3A8A] text-white'
            }`}
          >
            <span>{hasFitnessData ? 'مشاهده / ویرایش' : 'شروع ارزیابی'}</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </button>
        </article>

        {/* Card 2: Functional Movement Screen (FMS) */}
        <article
          role="button"
          tabIndex={0}
          onClick={() => onSelectModule('fms')}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectModule('fms');
            }
          }}
          className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#1E40AF]/50 p-5 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/80 text-[#D97706] flex items-center justify-center shrink-0 group-hover:bg-[#F59E0B] group-hover:text-[#0F172A] transition-colors">
                <ClipboardCheck className="w-5 h-5" />
              </div>

              {!fmsSummary.hasData ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] text-[11px] font-bold">
                  ثبت‌نشده
                </span>
              ) : fmsSummary.result.complete && fmsSummary.result.total !== null ? (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                    fmsSummary.result.status === 'pain'
                      ? 'bg-[#FEF2F2] border-rose-200 text-[#DC2626]'
                      : fmsSummary.result.status === 'good'
                        ? 'bg-[#ECFDF5] border-emerald-200 text-[#059669]'
                        : 'bg-[#FFFBEB] border-amber-200 text-[#D97706]'
                  }`}
                >
                  {fmsSummary.result.status === 'good' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>امتیاز: {toPersianDigits(fmsSummary.result.total)}/۲۱</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFFBEB] border border-amber-200 text-[#D97706] text-[11px] font-bold">
                  <Activity className="w-3.5 h-3.5 shrink-0" />
                  <span>ناقص ({toPersianDigits(fmsSummary.recordedCount)}/۷)</span>
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-black text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                ارزیابی حرکتی (FMS)
              </h3>
              <p className="text-xs text-[#64748B] leading-5">
                غربالگری ۷ حرکت پایه و شناسایی عدم تقارن
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onSelectModule('fms');
            }}
            className={`w-full min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              fmsSummary.hasData
                ? 'bg-[#F8FAFC] hover:bg-blue-50 border border-[#E2E8F0] hover:border-blue-200 text-[#1E40AF]'
                : 'bg-[#1E40AF] hover:bg-[#1E3A8A] text-white'
            }`}
          >
            <span>{fmsSummary.hasData ? 'مشاهده / ویرایش' : 'شروع ارزیابی'}</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </button>
        </article>

        {/* Card 3: Dynamic Balance (Y-Balance) */}
        <article
          role="button"
          tabIndex={0}
          onClick={() => onSelectModule('ybalance')}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectModule('ybalance');
            }
          }}
          className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#1E40AF]/50 p-5 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[#059669] flex items-center justify-center shrink-0 group-hover:bg-[#059669] group-hover:text-white transition-colors">
                <Compass className="w-5 h-5" />
              </div>

              {!yBalanceSummary.hasData ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] text-[11px] font-bold">
                  ثبت‌نشده
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                    yBalanceSummary.metrics.status === 'risk'
                      ? 'bg-[#FEF2F2] border-rose-200 text-[#DC2626]'
                      : yBalanceSummary.metrics.status === 'warning'
                        ? 'bg-[#FFFBEB] border-amber-200 text-[#D97706]'
                        : 'bg-[#ECFDF5] border-emerald-200 text-[#059669]'
                  }`}
                >
                  {yBalanceSummary.metrics.status === 'optimal' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{yBalanceSummary.metrics.statusLabelFa}</span>
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-black text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                تعادل پویا (Y-Balance)
              </h3>
              <p className="text-xs text-[#64748B] leading-5">
                ارزیابی ثبات و تقارن اندام تحتانی
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onSelectModule('ybalance');
            }}
            className={`w-full min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              yBalanceSummary.hasData
                ? 'bg-[#F8FAFC] hover:bg-blue-50 border border-[#E2E8F0] hover:border-blue-200 text-[#1E40AF]'
                : 'bg-[#1E40AF] hover:bg-[#1E3A8A] text-white'
            }`}
          >
            <span>{yBalanceSummary.hasData ? 'مشاهده / ویرایش' : 'شروع ارزیابی'}</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </button>
        </article>

        {/* Card 4: Postural Assessment */}
        <article
          role="button"
          tabIndex={0}
          onClick={() => onSelectModule('posture')}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectModule('posture');
            }
          }}
          className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#1E40AF]/50 p-5 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 rounded-xl bg-violet-50 border border-violet-200/80 text-violet-700 flex items-center justify-center shrink-0 group-hover:bg-violet-600 group-hover:text-white transition-colors">
                <PersonStanding className="w-5 h-5" />
              </div>

              {!postureSummary.hasData ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] text-[11px] font-bold">
                  ثبت‌نشده
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                    postureSummary.severeCount > 0
                      ? 'bg-[#FEF2F2] border-rose-200 text-[#DC2626]'
                      : postureSummary.followUpCount > 0
                        ? 'bg-[#FFFBEB] border-amber-200 text-[#D97706]'
                        : 'bg-[#ECFDF5] border-emerald-200 text-[#059669]'
                  }`}
                >
                  {postureSummary.severeCount > 0 ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {postureSummary.dateJalali ? `ثبت‌شده: ${toPersianDigits(postureSummary.dateJalali)}` : 'ثبت‌شده'}
                    {postureSummary.followUpCount > 0
                      ? ` · ${toPersianDigits(postureSummary.followUpCount)} مورد پیگیری`
                      : ''}
                  </span>
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-black text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                ارزیابی ناهنجاری‌های قامتی
              </h3>
              <p className="text-xs text-[#64748B] leading-5">
                غربالگری ۳ نمای جانبی، قدامی و خلفی با قابلیت ارجاع مستقیم به بازتوانی
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onSelectModule('posture');
            }}
            className={`w-full min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              postureSummary.hasData
                ? 'bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] hover:border-violet-200 text-violet-700'
                : 'bg-[#1E40AF] hover:bg-[#1E3A8A] text-white'
            }`}
          >
            <span>{postureSummary.hasData ? 'مشاهده / ویرایش' : 'شروع ارزیابی'}</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </button>
        </article>

        {/* Card 5: Periodic Monitoring & Progress Comparison */}
        <article
          role="button"
          tabIndex={0}
          onClick={() => onSelectModule('periodic')}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectModule('periodic');
            }
          }}
          className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#1E40AF]/50 p-5 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <History className="w-5 h-5" />
              </div>

              {periodicSummary.hasEnoughForCompare ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{toPersianDigits(periodicSummary.totalSessions)} دوره ثبت‌شده</span>
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] text-[11px] font-bold">
                  نیازمند حداقل ۲ ارزیابی
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-black text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                پایش و مقایسه دوره‌ای
              </h3>
              <p className="text-xs text-[#64748B] leading-5">
                نمودار روند پیشرفت و مقایسه رکوردهای ثبت‌شده در بازه‌های زمانی مختلف
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onSelectModule('periodic');
            }}
            className={`w-full min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              periodicSummary.hasEnoughForCompare
                ? 'bg-[#F8FAFC] hover:bg-indigo-50 border border-[#E2E8F0] hover:border-indigo-200 text-indigo-700'
                : 'bg-[#1E40AF] hover:bg-[#1E3A8A] text-white'
            }`}
          >
            <span>{periodicSummary.hasEnoughForCompare ? 'مشاهده روند و مقایسه' : 'ثبت و مدیریت دوره‌ها'}</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </button>
        </article>
      </div>
    </section>
  );
};
