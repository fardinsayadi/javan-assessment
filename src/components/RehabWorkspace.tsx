import React, { useCallback, useEffect, useMemo, useState } from 'react';
import DatePicker, { DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import { AthleteData } from '../types/fitness';
import type { RehabReferralDraft } from './PosturalAssessmentForm';
import {
  CLINICAL_RED_FLAGS,
  COMMON_BODY_REGIONS,
  REHAB_MECHANISM_LABELS,
  REHAB_PHASE_LABELS,
  REHAB_SEVERITY_LABELS,
  REHAB_SIDE_LABELS,
  REHAB_STATUS_LABELS,
  RehabCase,
  RehabCaseWithLogs,
  RehabMechanism,
  RehabSeverityGrade,
  RehabSide,
  RehabStatus,
  SWELLING_LEVEL_LABELS,
  SwellingLevel,
} from '../types/rehab';
import {
  createRehabCase,
  createRehabLog,
  deleteRehabCase,
  deleteRehabLog,
  fetchRehabCaseDetail,
  fetchRehabCases,
  updateRehabCase,
} from '../lib/api';
import { toPersianDigits } from '../lib/formatFa';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';

export type RehabSubTab = 'cases' | 'new';

interface RehabWorkspaceProps {
  subTab: RehabSubTab;
  onChangeSubTab: (tab: RehabSubTab) => void;
  athletes: AthleteData[];
  onBackToHub: () => void;
  onRehabCountChange?: (activeCount: number) => void;
  initialReferralDraft?: RehabReferralDraft | null;
  onConsumeReferralDraft?: () => void;
}

function todayJalaliString(): string {
  return new DateObject({ calendar: persian, locale: persian_fa }).format('YYYY/MM/DD');
}

function normalizeFa(text: string): string {
  return text.trim().toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک');
}

export const RehabWorkspace: React.FC<RehabWorkspaceProps> = ({
  subTab,
  onChangeSubTab,
  athletes,
  onBackToHub,
  onRehabCountChange,
  initialReferralDraft,
  onConsumeReferralDraft,
}) => {
  const [cases, setCases] = useState<RehabCase[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RehabStatus>('all');

  const [selectedCase, setSelectedCase] = useState<RehabCaseWithLogs | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [confirmDeleteCase, setConfirmDeleteCase] = useState<RehabCase | null>(null);
  const [savingAction, setSavingAction] = useState(false);

  // New Case Form State
  const [athleteName, setAthleteName] = useState('');
  const [athleteAge, setAthleteAge] = useState<string>('');
  const [athleteGender, setAthleteGender] = useState<'male' | 'female'>('male');
  const [bodyRegion, setBodyRegion] = useState('زانو');
  const [injuredStructure, setInjuredStructure] = useState('');
  const [side, setSide] = useState<RehabSide>('right');
  const [severityGrade, setSeverityGrade] = useState<RehabSeverityGrade>('grade_1');
  const [mechanism, setMechanism] = useState<RehabMechanism>('non_contact');
  const [injuryDateJalali, setInjuryDateJalali] = useState(todayJalaliString());
  const [currentPhase, setCurrentPhase] = useState<number>(1);
  const [redFlags, setRedFlags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // New Log Modal State
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logDateJalali, setLogDateJalali] = useState(todayJalaliString());
  const [painRest, setPainRest] = useState<number>(0);
  const [painActivity, setPainActivity] = useState<number>(2);
  const [swellingLevel, setSwellingLevel] = useState<SwellingLevel>('none');
  const [romAffected, setRomAffected] = useState<string>('');
  const [romHealthy, setRomHealthy] = useState<string>('');
  const [lsiPercent, setLsiPercent] = useState<string>('');
  const [psychReadiness, setPsychReadiness] = useState<string>('70');
  const [phaseAtLog, setPhaseAtLog] = useState<number>(1);
  const [coachNote, setCoachNote] = useState('');
  const [logError, setLogError] = useState<string | null>(null);

  const loadCases = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const data = await fetchRehabCases();
      setCases(data);
      const activeCount = data.filter(c => c.status === 'active').length;
      onRehabCountChange?.(activeCount);
    } catch (error) {
      setListError(error instanceof Error ? error.message : 'دریافت لیست پرونده‌های بازتوانی ناموفق بود.');
    } finally {
      setLoadingList(false);
    }
  }, [onRehabCountChange]);

  useEffect(() => {
    loadCases();
  }, [loadCases]);

  // When switching to 'new' tab from sidebar, clear detail view
  useEffect(() => {
    if (subTab === 'new') {
      setSelectedCase(null);
    }
  }, [subTab]);

  // Prefill intake form when referred from Track A Postural Assessment
  useEffect(() => {
    if (!initialReferralDraft) return;
    setSelectedCase(null);
    setAthleteName(initialReferralDraft.athleteName);
    setAthleteAge(initialReferralDraft.athleteAge ? String(initialReferralDraft.athleteAge) : '');
    setAthleteGender(initialReferralDraft.athleteGender);
    setInjuryDateJalali(initialReferralDraft.injuryDateJalali || todayJalaliString());
    setBodyRegion(initialReferralDraft.bodyRegion || 'کمر');
    setInjuredStructure('ناهنجاری قامتی / ارجاع ارزیابی');
    setMechanism('overuse');
    setNotes(initialReferralDraft.notes);
    setFormError(null);
    onConsumeReferralDraft?.();
  }, [initialReferralDraft, onConsumeReferralDraft]);

  const openCaseDetail = async (id: string) => {
    setLoadingDetail(true);
    try {
      const detail = await fetchRehabCaseDetail(id);
      setSelectedCase(detail);
      setPhaseAtLog(detail.currentPhase);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'دریافت جزئیات پرونده ناموفق بود.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const filteredCases = useMemo(() => {
    const q = normalizeFa(searchQuery);
    return cases.filter(c => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = normalizeFa(`${c.athleteName} ${c.bodyRegion} ${c.injuredStructure || ''}`);
      return haystack.includes(q);
    });
  }, [cases, searchQuery, statusFilter]);

  const toggleRedFlag = (flag: string) => {
    setRedFlags(prev => (prev.includes(flag) ? prev.filter(f => f !== flag) : [...prev, flag]));
  };

  const resetNewCaseForm = () => {
    setAthleteName('');
    setAthleteAge('');
    setAthleteGender('male');
    setBodyRegion('زانو');
    setInjuredStructure('');
    setSide('right');
    setSeverityGrade('grade_1');
    setMechanism('non_contact');
    setInjuryDateJalali(todayJalaliString());
    setCurrentPhase(1);
    setRedFlags([]);
    setNotes('');
    setFormError(null);
  };

  const handleCreateCaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!athleteName.trim()) {
      setFormError('لطفاً نام و نام خانوادگی ورزشکار را وارد کنید.');
      return;
    }
    if (!bodyRegion.trim()) {
      setFormError('لطفاً ناحیه آسیب‌دیده را مشخص کنید.');
      return;
    }

    setSavingAction(true);
    setFormError(null);
    try {
      const parsedAge = athleteAge.trim() ? Number(athleteAge) : null;
      const created = await createRehabCase({
        athleteName: athleteName.trim(),
        athleteAge: parsedAge && Number.isFinite(parsedAge) ? Math.round(parsedAge) : null,
        athleteGender,
        bodyRegion: bodyRegion.trim(),
        injuredStructure: injuredStructure.trim() || null,
        side,
        severityGrade,
        mechanism,
        injuryDateJalali: injuryDateJalali.trim() || todayJalaliString(),
        currentPhase,
        status: 'active',
        redFlags,
        notes: notes.trim() || null,
      });
      resetNewCaseForm();
      await loadCases();
      setSelectedCase(created);
      onChangeSubTab('cases');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'ثبت پرونده آسیب ناموفق بود.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleUpdateCaseQuick = async (patch: { currentPhase?: number; status?: RehabStatus }) => {
    if (!selectedCase || savingAction) return;
    setSavingAction(true);
    try {
      const updated = await updateRehabCase(selectedCase.id, patch);
      setSelectedCase(updated);
      await loadCases();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'به‌روزرسانی پرونده ناموفق بود.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleConfirmDeleteCase = async () => {
    if (!confirmDeleteCase || savingAction) return;
    setSavingAction(true);
    try {
      await deleteRehabCase(confirmDeleteCase.id);
      if (selectedCase?.id === confirmDeleteCase.id) {
        setSelectedCase(null);
      }
      setConfirmDeleteCase(null);
      await loadCases();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'حذف پرونده ناموفق بود.');
    } finally {
      setSavingAction(false);
    }
  };

  const openNewLogModal = () => {
    if (!selectedCase) return;
    setLogDateJalali(todayJalaliString());
    setPainRest(0);
    setPainActivity(2);
    setSwellingLevel('none');
    setRomAffected('');
    setRomHealthy('');
    setLsiPercent('');
    setPsychReadiness('75');
    setPhaseAtLog(selectedCase.currentPhase);
    setCoachNote('');
    setLogError(null);
    setIsLogModalOpen(true);
  };

  const handleCreateLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;

    const toOptNum = (val: string) => {
      if (!val.trim()) return null;
      const num = Number(val);
      return Number.isFinite(num) ? num : null;
    };

    setSavingAction(true);
    setLogError(null);
    try {
      await createRehabLog(selectedCase.id, {
        logDateJalali: logDateJalali.trim() || todayJalaliString(),
        painRest,
        painActivity,
        swellingLevel,
        romAffected: toOptNum(romAffected),
        romHealthy: toOptNum(romHealthy),
        lsiPercent: toOptNum(lsiPercent),
        psychReadiness: toOptNum(psychReadiness) !== null ? Math.round(Number(psychReadiness)) : null,
        phaseAtLog,
        coachNote: coachNote.trim() || null,
      });
      setIsLogModalOpen(false);
      await openCaseDetail(selectedCase.id);
      await loadCases();
    } catch (error) {
      setLogError(error instanceof Error ? error.message : 'ثبت جلسه پایش ناموفق بود.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!selectedCase) return;
    if (!window.confirm('آیا از حذف این جلسه پایش اطمینان دارید؟')) return;
    setSavingAction(true);
    try {
      await deleteRehabLog(selectedCase.id, logId);
      await openCaseDetail(selectedCase.id);
      await loadCases();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'حذف جلسه پایش ناموفق بود.');
    } finally {
      setSavingAction(false);
    }
  };

  const statusBadgeClass = (status: RehabStatus) => {
    if (status === 'rts_cleared') return 'bg-[#ECFDF5] border-emerald-200 text-[#059669]';
    if (status === 'closed') return 'bg-slate-100 border-slate-200 text-[#475569]';
    return 'bg-blue-50 border-blue-200 text-[#1E40AF]';
  };

  // ======================== VIEW: CASE DETAIL + MONITORING LOGS ========================
  if (subTab === 'cases' && selectedCase) {
    const chronologicalLogs = [...selectedCase.logs].reverse();
    const latestLog = selectedCase.logs[0] || null;

    return (
      <div className="space-y-4 sm:space-y-5 animate-fadeIn min-w-0">
        {/* Back Strip */}
        <div className="flex items-center justify-between gap-2 px-1 text-xs">
          <button
            type="button"
            onClick={() => setSelectedCase(null)}
            className="inline-flex items-center gap-1.5 font-bold text-[#059669] hover:bg-emerald-50 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span>بازگشت به لیست پرونده‌های آسیب</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteCase(selectedCase)}
            className="inline-flex items-center gap-1 text-[#DC2626] hover:bg-[#FEF2F2] px-2.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>حذف پرونده</span>
          </button>
        </div>

        {/* Clinical Case Header Card */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-base sm:text-lg font-black text-[#0F172A]">
                  {selectedCase.athleteName}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${statusBadgeClass(selectedCase.status)}`}
                >
                  {REHAB_STATUS_LABELS[selectedCase.status]}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                {selectedCase.athleteAge && <span>{toPersianDigits(selectedCase.athleteAge)} سال</span>}
                {selectedCase.athleteGender && (
                  <>
                    <span className="text-[#CBD5E1]">·</span>
                    <span>{selectedCase.athleteGender === 'female' ? 'زن' : 'مرد'}</span>
                  </>
                )}
                <span className="text-[#CBD5E1]">·</span>
                <strong className="text-[#0F172A]">
                  {selectedCase.bodyRegion}
                  {selectedCase.injuredStructure ? ` (${selectedCase.injuredStructure})` : ''}
                </strong>
                <span className="text-[#CBD5E1]">·</span>
                <span>سمت {REHAB_SIDE_LABELS[selectedCase.side]}</span>
                <span className="text-[#CBD5E1]">·</span>
                <span>{REHAB_SEVERITY_LABELS[selectedCase.severityGrade]}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#64748B] pt-0.5">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-[#059669]" />
                  <span>تاریخ وقوع آسیب: {toPersianDigits(selectedCase.injuryDateJalali)}</span>
                </span>
                <span>مکانیسم: {REHAB_MECHANISM_LABELS[selectedCase.mechanism]}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={openNewLogModal}
              className="w-full sm:w-auto min-h-10 px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>ثبت جلسه پایش جدید</span>
            </button>
          </div>

          {/* Red Flags Alert Banner */}
          {selectedCase.redFlags.length > 0 && (
            <div className="rounded-xl bg-[#FEF2F2] border border-rose-200 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#DC2626]">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>پرچم‌های قرمز بالینی ثبت‌شده (نیازمند احتیاط / ارجاع تخصصی):</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedCase.redFlags.map(flag => (
                  <span
                    key={flag}
                    className="px-2.5 py-0.5 rounded-lg bg-white border border-rose-200 text-[11px] font-bold text-[#DC2626]"
                  >
                    {flag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Quick Phase Stepper & Status Controls */}
          <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#0F172A]">
                نوار پیشرفت ۴ فاز بازتوانی
              </div>
              {selectedCase.currentPhase < 4 && (
                <button
                  type="button"
                  disabled={savingAction}
                  onClick={() => handleUpdateCaseQuick({ currentPhase: selectedCase.currentPhase + 1 })}
                  className="min-h-8 px-3 py-1 rounded-xl bg-[#ECFDF5] hover:bg-emerald-100 border border-emerald-200 text-[#059669] text-[11px] font-extrabold transition-colors cursor-pointer disabled:opacity-50"
                >
                  ارتقا به فاز {toPersianDigits(selectedCase.currentPhase + 1)} ←
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[1, 2, 3, 4].map(phase => {
                const isDone = phase < selectedCase.currentPhase;
                const isCurrent = phase === selectedCase.currentPhase;
                return (
                  <button
                    key={phase}
                    type="button"
                    disabled={savingAction}
                    onClick={() => handleUpdateCaseQuick({ currentPhase: phase })}
                    className={`p-2.5 rounded-xl border text-right transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#059669] text-white border-[#059669] shadow-2xs'
                        : isDone
                          ? 'bg-[#ECFDF5] text-[#059669] border-emerald-200'
                          : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white'
                    }`}
                  >
                    <div className="text-[10px] font-bold opacity-85">فاز {toPersianDigits(phase)}</div>
                    <div className="text-[11px] font-extrabold mt-0.5 leading-4">
                      {phase === 1
                        ? 'حاد و محافظتی'
                        : phase === 2
                          ? 'قدرت و کنترل'
                          : phase === 3
                            ? 'توان و چابکی'
                            : 'بازگشت به ورزش (RTS)'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-bold text-[#64748B]">وضعیت پرونده:</span>
              <div className="flex items-center gap-1.5">
                {(['active', 'rts_cleared', 'closed'] as const).map(st => (
                  <button
                    key={st}
                    type="button"
                    disabled={savingAction}
                    onClick={() => handleUpdateCaseQuick({ status: st })}
                    className={`min-h-8 px-3 rounded-xl text-[11px] font-extrabold border transition-colors cursor-pointer ${
                      selectedCase.status === st
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white'
                    }`}
                  >
                    {st === 'active' ? 'فعال' : st === 'rts_cleared' ? 'آماده RTS' : 'بسته‌شده'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {selectedCase.notes && (
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-xs text-[#475569] leading-6">
              <strong className="text-[#0F172A]">یادداشت پرونده: </strong>
              {selectedCase.notes}
            </div>
          )}
        </div>

        {/* Latest Monitoring KPI Strip */}
        {latestLog && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 shadow-xs">
              <div className="text-[11px] text-[#64748B] font-semibold">درد حین فعالیت</div>
              <div className="text-lg font-black text-[#0F172A] mt-1">
                {toPersianDigits(latestLog.painActivity)} <span className="text-xs font-normal text-[#64748B]">/ ۱۰</span>
              </div>
              <div className="text-[10px] text-[#64748B] mt-0.5">
                استراحت: {toPersianDigits(latestLog.painRest)}/۱۰
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 shadow-xs">
              <div className="text-[11px] text-[#64748B] font-semibold">سطح تورم</div>
              <div className="text-sm font-black text-[#0F172A] mt-1.5">
                {SWELLING_LEVEL_LABELS[latestLog.swellingLevel]}
              </div>
              <div className="text-[10px] text-[#64748B] mt-1">
                {toPersianDigits(latestLog.logDateJalali)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 shadow-xs">
              <div className="text-[11px] text-[#64748B] font-semibold">دامنه حرکتی (ROM)</div>
              <div className="text-sm font-black text-[#0F172A] mt-1.5">
                {latestLog.romAffected !== null ? toPersianDigits(latestLog.romAffected) : '—'}
                {latestLog.romHealthy !== null ? ` / ${toPersianDigits(latestLog.romHealthy)}` : ''}
              </div>
              <div className="text-[10px] text-[#64748B] mt-1">سمت درگیر / سالم</div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 shadow-xs space-y-1">
              <div className="text-[11px] text-[#64748B] font-semibold">تقارن اندام (LSI)</div>
              <div
                className={`text-lg font-black ${
                  latestLog.lsiPercent !== null && latestLog.lsiPercent >= 90
                    ? 'text-[#059669]'
                    : latestLog.lsiPercent !== null
                      ? 'text-[#D97706]'
                      : 'text-[#0F172A]'
                }`}
              >
                {latestLog.lsiPercent !== null ? `${toPersianDigits(latestLog.lsiPercent)}٪` : '—'}
              </div>
              {latestLog.lsiPercent !== null ? (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                    latestLog.lsiPercent >= 90
                      ? 'bg-[#ECFDF5] border-emerald-200 text-[#059669]'
                      : 'bg-[#FFFBEB] border-amber-300 text-[#D97706]'
                  }`}
                >
                  {latestLog.lsiPercent >= 90 ? 'آماده عبور / محدوده ایمن RTS' : 'نیازمند تقویت (کمتر از ۹۰٪)'}
                </span>
              ) : (
                <div className="text-[10px] text-[#64748B]">هدف RTS: ≥ ۹۰٪</div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 shadow-xs col-span-2 sm:col-span-1">
              <div className="text-[11px] text-[#64748B] font-semibold">آمادگی روانی</div>
              <div className="text-lg font-black text-[#1E40AF] mt-1">
                {latestLog.psychReadiness !== null ? `${toPersianDigits(latestLog.psychReadiness)}٪` : '—'}
              </div>
              <div className="text-[10px] text-[#64748B] mt-0.5">اعتمادبه‌نفس بازگشت</div>
            </div>
          </div>
        )}

        {/* Dual Trend Chart: Pain Activity (0-10) & LSI (0-100%) */}
        {chronologicalLogs.length >= 2 && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-black text-[#0F172A]">نمودار روند درد فعالیت و شاخص تقارن (LSI)</span>
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#DC2626] font-bold">
                  <span className="w-3 h-0.5 bg-[#DC2626] inline-block" />
                  درد فعالیت (۰ تا ۱۰)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#059669] font-bold">
                  <span className="w-3 h-0.5 bg-[#059669] inline-block" />
                  تقارن LSI (٪)
                </span>
              </div>
            </div>
            <div className="w-full overflow-x-auto" dir="ltr">
              <svg viewBox="0 0 580 165" className="w-full min-w-[320px] h-[165px]">
                {/* Grid lines (scaled 0..100 for LSI and 0..10 for Pain) */}
                {[0, 30, 60, 90, 100].map(val => {
                  const y = 130 - (val / 100) * 108;
                  const isRtsLine = val === 90;
                  return (
                    <g key={val}>
                      <line
                        x1="40"
                        y1={y}
                        x2="540"
                        y2={y}
                        stroke={isRtsLine ? '#10B981' : '#F1F5F9'}
                        strokeWidth={isRtsLine ? '1.2' : '1'}
                        strokeDasharray={isRtsLine ? '4 3' : undefined}
                      />
                      {/* Left axis: Pain 0..10 */}
                      <text x="32" y={y + 3} textAnchor="end" fontSize="9" fill="#DC2626">
                        {val / 10}
                      </text>
                      {/* Right axis: LSI % */}
                      <text x="546" y={y + 3} textAnchor="start" fontSize="9" fill="#059669">
                        {val}%
                      </text>
                    </g>
                  );
                })}
                {(() => {
                  const stepX = 460 / Math.max(1, chronologicalLogs.length - 1);
                  const painPts = chronologicalLogs.map((l, idx) => ({
                    x: 60 + idx * stepX,
                    y: 130 - (Math.max(0, Math.min(10, l.painActivity)) / 10) * 108,
                    pain: l.painActivity,
                    date: l.logDateJalali,
                  }));
                  const lsiPts = chronologicalLogs
                    .map((l, idx) =>
                      l.lsiPercent !== null
                        ? {
                            x: 60 + idx * stepX,
                            y: 130 - (Math.max(0, Math.min(100, l.lsiPercent)) / 100) * 108,
                            lsi: l.lsiPercent,
                          }
                        : null
                    )
                    .filter((item): item is { x: number; y: number; lsi: number } => item !== null);

                  const painLine = painPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                  const lsiLine = lsiPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

                  return (
                    <>
                      {lsiPts.length >= 2 && (
                        <polyline
                          fill="none"
                          stroke="#059669"
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          points={lsiLine}
                        />
                      )}
                      <polyline
                        fill="none"
                        stroke="#DC2626"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={painLine}
                      />
                      {lsiPts.map((p, i) => (
                        <g key={`lsi-${i}`}>
                          <circle cx={p.x} cy={p.y} r="4" fill="#059669" stroke="#FFFFFF" strokeWidth="1.5" />
                          <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize="9" fontWeight="700" fill="#059669">
                            {p.lsi}%
                          </text>
                        </g>
                      ))}
                      {painPts.map((p, i) => (
                        <g key={`pain-${i}`}>
                          <circle cx={p.x} cy={p.y} r="4" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
                          <text x={p.x} y={p.y + 13} textAnchor="middle" fontSize="9" fontWeight="700" fill="#DC2626">
                            {p.pain}
                          </text>
                          <text x={p.x} y="152" textAnchor="middle" fontSize="8.5" fill="#64748B">
                            {p.date.slice(5)}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            </div>
          </div>
        )}

        {/* Monitoring Logs History List */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h3 className="text-sm font-black text-[#0F172A] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#059669]" />
              <span>لاگ جلسات پایش و ارزیابی دوره‌ای</span>
            </h3>
            <span className="px-2 py-0.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-bold text-[#475569]">
              {toPersianDigits(selectedCase.logs.length)} جلسه
            </span>
          </div>

          {selectedCase.logs.length === 0 ? (
            <div className="py-10 text-center space-y-2 bg-[#F8FAFC] rounded-xl border border-dashed border-[#CBD5E1]">
              <div className="text-xs font-bold text-[#0F172A]">هنوز جلسه پایشی برای این پرونده ثبت نشده است</div>
              <p className="text-[11px] text-[#64748B]">
                با ثبت جلسات پایش، روند درد، تورم، دامنه حرکتی و شاخص تقارن (LSI) را پیگیری کنید.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {selectedCase.logs.map(log => (
                <div key={log.id} className="py-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center flex-wrap gap-2 text-xs">
                      <span className="font-extrabold text-[#0F172A]">
                        {toPersianDigits(log.logDateJalali)}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#059669] text-[10px] font-bold">
                        {REHAB_PHASE_LABELS[log.phaseAtLog]?.short || `فاز ${toPersianDigits(log.phaseAtLog)}`}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] text-[10px] font-bold">
                        تورم: {SWELLING_LEVEL_LABELS[log.swellingLevel]}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      className="p-1 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                      title="حذف جلسه"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2.5">
                    <div>
                      <span className="text-[#64748B]">درد استراحت: </span>
                      <strong className="text-[#0F172A]">{toPersianDigits(log.painRest)}/۱۰</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B]">درد فعالیت: </span>
                      <strong className="text-[#0F172A]">{toPersianDigits(log.painActivity)}/۱۰</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B]">ROM: </span>
                      <strong className="text-[#0F172A]">
                        {log.romAffected !== null ? toPersianDigits(log.romAffected) : '—'}
                        {log.romHealthy !== null ? ` / ${toPersianDigits(log.romHealthy)}` : ''}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#64748B]">LSI: </span>
                      <strong
                        className={
                          log.lsiPercent !== null && log.lsiPercent >= 90
                            ? 'text-[#059669]'
                            : log.lsiPercent !== null
                              ? 'text-[#D97706]'
                              : 'text-[#0F172A]'
                        }
                      >
                        {log.lsiPercent !== null ? `${toPersianDigits(log.lsiPercent)}٪` : '—'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#64748B]">آمادگی روانی: </span>
                      <strong className="text-[#1E40AF]">
                        {log.psychReadiness !== null ? `${toPersianDigits(log.psychReadiness)}٪` : '—'}
                      </strong>
                    </div>
                  </div>

                  {log.coachNote && (
                    <p className="text-xs text-[#475569] leading-5 pr-1">{log.coachNote}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* New Monitoring Log Modal */}
        {isLogModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => !savingAction && setIsLogModalOpen(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xl space-y-4 my-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                <h3 className="text-sm font-black text-[#0F172A]">
                  ثبت جلسه پایش برای «{selectedCase.athleteName}»
                </h3>
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(false)}
                  className="p-1 rounded-lg text-[#94A3B8] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateLogSubmit} className="space-y-3.5">
                {logError && (
                  <div className="rounded-xl bg-[#FEF2F2] border border-rose-200 px-3 py-2 text-xs font-bold text-[#DC2626]">
                    {logError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] mb-1">تاریخ جلسه (شمسی)</label>
                    <DatePicker
                      value={logDateJalali}
                      onChange={val => {
                        if (!val || Array.isArray(val)) return;
                        setLogDateJalali(val.format('YYYY/MM/DD'));
                      }}
                      calendar={persian}
                      locale={persian_fa}
                      format="YYYY/MM/DD"
                      calendarPosition="bottom-right"
                      editable={false}
                      containerClassName="w-full"
                      inputClass="w-full min-h-10 px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs font-bold text-[#0F172A] text-center cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] mb-1">فاز در زمان ثبت</label>
                    <select
                      value={phaseAtLog}
                      onChange={e => setPhaseAtLog(Number(e.target.value))}
                      className="w-full min-h-10 px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs font-bold text-[#0F172A]"
                    >
                      {[1, 2, 3, 4].map(p => (
                        <option key={p} value={p}>
                          {REHAB_PHASE_LABELS[p].title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] mb-1">
                      درد استراحت: <strong className="text-[#0F172A]">{toPersianDigits(painRest)} / ۱۰</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={painRest}
                      onChange={e => setPainRest(Number(e.target.value))}
                      className="w-full accent-[#059669]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] mb-1">
                      درد فعالیت: <strong className="text-[#DC2626]">{toPersianDigits(painActivity)} / ۱۰</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={painActivity}
                      onChange={e => setPainActivity(Number(e.target.value))}
                      className="w-full accent-[#DC2626]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] mb-1">سطح تورم مفصل/بافت</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['none', 'mild', 'moderate', 'severe'] as const).map(lvl => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSwellingLevel(lvl)}
                        className={`min-h-9 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                          swellingLevel === lvl
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                        }`}
                      >
                        {SWELLING_LEVEL_LABELS[lvl]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-[#334155] mb-1">ROM درگیر</label>
                    <input
                      type="number"
                      step="0.5"
                      placeholder="درجه/سم"
                      value={romAffected}
                      onChange={e => setRomAffected(e.target.value)}
                      className="w-full min-h-9 px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#334155] mb-1">ROM سالم</label>
                    <input
                      type="number"
                      step="0.5"
                      placeholder="درجه/سم"
                      value={romHealthy}
                      onChange={e => setRomHealthy(e.target.value)}
                      className="w-full min-h-9 px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#334155] mb-1">LSI (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      placeholder="مثلاً 88"
                      value={lsiPercent}
                      onChange={e => setLsiPercent(e.target.value)}
                      className="w-full min-h-9 px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#334155] mb-1">آمادگی روانی (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={psychReadiness}
                      onChange={e => setPsychReadiness(e.target.value)}
                      className="w-full min-h-9 px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-center"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] mb-1">یادداشت مربی / تمرینات جلسه</label>
                  <textarea
                    rows={2}
                    value={coachNote}
                    onChange={e => setCoachNote(e.target.value)}
                    placeholder="واکنش بافت به تمرین، محدودیت‌ها و برنامه جلسه بعد..."
                    className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
                  <button
                    type="button"
                    disabled={savingAction}
                    onClick={() => setIsLogModalOpen(false)}
                    className="min-h-9 px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-bold text-[#475569] cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    disabled={savingAction}
                    className="min-h-9 px-4 py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    {savingAction ? 'در حال ثبت...' : 'ذخیره جلسه پایش'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Case Confirm Modal */}
        {confirmDeleteCase && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => !savingAction && setConfirmDeleteCase(null)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xl space-y-4"
            >
              <div className="space-y-1">
                <h3 className="text-sm font-black text-[#0F172A]">حذف پرونده بازتوانی</h3>
                <p className="text-xs text-[#475569] leading-6">
                  آیا از حذف کامل پرونده «{confirmDeleteCase.athleteName}» ({confirmDeleteCase.bodyRegion}) و تمام لاگ‌های پایش آن اطمینان دارید؟
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={savingAction}
                  onClick={() => setConfirmDeleteCase(null)}
                  className="min-h-9 px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-bold text-[#475569] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  disabled={savingAction}
                  onClick={handleConfirmDeleteCase}
                  className="min-h-9 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  {savingAction ? 'در حال حذف...' : 'بله، حذف شود'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ======================== MAIN HEADER + CASES LIST OR NEW CASE FORM ========================
  return (
    <div className="space-y-4 sm:space-y-5 animate-fadeIn min-w-0">
      {/* Top Action Bar */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-[#0F172A] truncate">
              فضای تخصصی بازتوانی و آسیب‌های ورزشی
            </h2>
            <p className="text-[11px] text-[#64748B]">
              مدیریت مستقل پرونده‌های آسیب، فازبندی بازتوانی و پایش جلسات تا بازگشت به ورزش (RTS)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChangeSubTab(subTab === 'cases' ? 'new' : 'cases')}
            className="min-h-10 px-3.5 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {subTab === 'cases' ? <Plus className="w-4 h-4" /> : <ClipboardList className="w-4 h-4" />}
            <span>{subTab === 'cases' ? 'ثبت آسیب جدید' : 'لیست پرونده‌های آسیب'}</span>
          </button>
          <button
            type="button"
            onClick={onBackToHub}
            className="min-h-10 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#475569] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>داشبورد اصلی</span>
          </button>
        </div>
      </div>

      {/* Sub-View 1: Cases List */}
      {subTab === 'cases' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          {/* Search + Status Filters */}
          <div className="p-3.5 sm:p-4 border-b border-[#F1F5F9] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md w-full">
              <Search className="w-4 h-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="جستجو بر اساس نام ورزشکار یا ناحیه آسیب..."
                className="w-full min-h-10 pr-9 pl-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:outline-none text-xs"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-0.5 md:pb-0">
              {([
                ['all', 'همه'],
                ['active', 'فعال'],
                ['rts_cleared', 'آماده RTS'],
                ['closed', 'بسته‌شده'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`min-h-9 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                    statusFilter === key
                      ? 'bg-[#059669] text-white border-[#059669]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loadingList ? (
            <div className="py-12 text-center text-xs text-[#64748B] flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#059669]" />
              <span>در حال دریافت پرونده‌های بازتوانی...</span>
            </div>
          ) : listError ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs font-bold text-[#DC2626]">{listError}</p>
              <button
                type="button"
                onClick={loadCases}
                className="min-h-9 px-4 py-1.5 rounded-xl bg-[#0F172A] text-white text-xs font-bold cursor-pointer"
              >
                تلاش مجدد
              </button>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <HeartPulse className="w-9 h-9 text-[#CBD5E1] mx-auto" />
              <div className="text-sm font-bold text-[#0F172A]">پرونده بازتوانی‌ای یافت نشد</div>
              <p className="text-xs text-[#64748B] max-w-md mx-auto leading-6">
                برای شروع پایش آسیب و ثبت جلسات بازتوانی، اولین پرونده آسیب را ایجاد کنید.
              </p>
              <button
                type="button"
                onClick={() => onChangeSubTab('new')}
                className="min-h-10 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>ثبت اولین پرونده آسیب</span>
              </button>
            </div>
          ) : (
            <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredCases.map(item => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#E2E8F0] hover:border-emerald-300 bg-white p-4 shadow-2xs transition-all flex flex-col justify-between gap-3.5 min-w-0"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-sm font-black text-[#0F172A] truncate">
                            {item.athleteName}
                          </h3>
                          {item.redFlags.length > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FEF2F2] border border-rose-200 text-[#DC2626] text-[10px] font-bold">
                              <AlertTriangle className="w-3 h-3" />
                              <span>پرچم قرمز</span>
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#475569] mt-0.5">
                          <strong className="text-[#0F172A]">{item.bodyRegion}</strong>
                          {item.injuredStructure ? ` — ${item.injuredStructure}` : ''} · سمت {REHAB_SIDE_LABELS[item.side]}
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold shrink-0 ${statusBadgeClass(item.status)}`}
                      >
                        {item.status === 'active' ? 'فعال' : item.status === 'rts_cleared' ? 'آماده RTS' : 'بسته'}
                      </span>
                    </div>

                    {/* Phase Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#059669]">
                          {REHAB_PHASE_LABELS[item.currentPhase]?.short}
                        </span>
                        <span className="text-[#64748B]">
                          وقوع آسیب: {toPersianDigits(item.injuryDateJalali)}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[1, 2, 3, 4].map(step => (
                          <div
                            key={step}
                            className={`h-1.5 rounded-full ${
                              step <= item.currentPhase ? 'bg-[#059669]' : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Latest Log Mini Strip */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2">
                      <span>شدت: <strong className="text-[#0F172A]">{REHAB_SEVERITY_LABELS[item.severityGrade]}</strong></span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span>جلسات پایش: <strong className="text-[#0F172A]">{toPersianDigits(item.logsCount ?? 0)}</strong></span>
                      {item.latestLog && (
                        <>
                          <span className="text-[#CBD5E1]">·</span>
                          <span>درد فعالیت: <strong className="text-[#DC2626]">{toPersianDigits(item.latestLog.painActivity)}/۱۰</strong></span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={loadingDetail}
                      onClick={() => openCaseDetail(item.id)}
                      className="flex-1 min-h-9 px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      مشاهده پرونده و پایش
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCase(item)}
                      className="min-h-9 px-2.5 py-1.5 rounded-xl border border-rose-200 text-[#DC2626] hover:bg-[#FEF2F2] text-xs font-bold transition-colors cursor-pointer shrink-0"
                      title="حذف پرونده"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-View 2: New Injury Intake Form */}
      {subTab === 'new' && (
        <form
          onSubmit={handleCreateCaseSubmit}
          className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-6 shadow-xs space-y-5 max-w-3xl"
        >
          <div className="border-b border-[#F1F5F9] pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#0F172A]">ثبت پرونده آسیب ورزشی جدید</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                اطلاعات بالینی آسیب را وارد کنید تا پرونده بازتوانی و لاگ جلسات ایجاد شود.
              </p>
            </div>

            {athletes.length > 0 && (
              <select
                defaultValue=""
                onChange={e => {
                  const picked = athletes.find(a => a.id === e.target.value);
                  if (!picked) return;
                  setAthleteName(picked.name);
                  setAthleteAge(picked.age ? String(picked.age) : '');
                  setAthleteGender(picked.gender);
                }}
                className="min-h-9 px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-[#475569]"
              >
                <option value="">پر کردن سریع از لیست ورزشکاران...</option>
                {athletes.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.name || 'بدون نام'}
                  </option>
                ))}
              </select>
            )}
          </div>

          {formError && (
            <div className="rounded-xl bg-[#FEF2F2] border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-[#DC2626]">
              {formError}
            </div>
          )}

          {/* Athlete Base Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-1">
              <label className="block text-xs font-bold text-[#334155] mb-1.5">نام و نام خانوادگی *</label>
              <input
                type="text"
                required
                value={athleteName}
                onChange={e => setAthleteName(e.target.value)}
                placeholder="مثلاً: رضا کریمی"
                className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:outline-none text-xs font-bold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1.5">سن (سال)</label>
              <input
                type="number"
                min={5}
                max={100}
                value={athleteAge}
                onChange={e => setAthleteAge(e.target.value)}
                placeholder="مثلاً ۲۶"
                className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:outline-none text-xs font-bold text-center"
              />
            </div>

            <div>
              <span className="block text-xs font-bold text-[#334155] mb-1.5">جنسیت</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['male', 'female'] as const).map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setAthleteGender(g)}
                    className={`min-h-10 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                      athleteGender === g
                        ? 'bg-[#059669] text-white border-[#059669]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                    }`}
                  >
                    {g === 'male' ? 'مرد' : 'زن'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Injury Region & Structure */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-[#334155]">ناحیه آسیب‌دیده *</label>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_BODY_REGIONS.map(region => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setBodyRegion(region)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    bodyRegion === region
                      ? 'bg-[#059669] text-white border-[#059669]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white'
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">ناحیه بدن (قابل ویرایش)</label>
                <input
                  type="text"
                  required
                  value={bodyRegion}
                  onChange={e => setBodyRegion(e.target.value)}
                  className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">ساختار درگیر (اختیاری)</label>
                <input
                  type="text"
                  value={injuredStructure}
                  onChange={e => setInjuredStructure(e.target.value)}
                  placeholder="مثلاً: ACL، لیگامان جانبی، روتاتور کاف"
                  className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
                />
              </div>
            </div>
          </div>

          {/* Clinical Classification */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1.5">سمت درگیر</label>
              <select
                value={side}
                onChange={e => setSide(e.target.value as RehabSide)}
                className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold"
              >
                {(['right', 'left', 'bilateral'] as const).map(s => (
                  <option key={s} value={s}>
                    {REHAB_SIDE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1.5">شدت آسیب</label>
              <select
                value={severityGrade}
                onChange={e => setSeverityGrade(e.target.value as RehabSeverityGrade)}
                className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold"
              >
                {(['grade_1', 'grade_2', 'grade_3', 'post_op'] as const).map(g => (
                  <option key={g} value={g}>
                    {REHAB_SEVERITY_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1.5">مکانیسم آسیب</label>
              <select
                value={mechanism}
                onChange={e => setMechanism(e.target.value as RehabMechanism)}
                className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold"
              >
                {(['non_contact', 'contact', 'overuse'] as const).map(m => (
                  <option key={m} value={m}>
                    {REHAB_MECHANISM_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Injury Date & Starting Phase */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1.5">تاریخ وقوع آسیب (شمسی) *</label>
              <DatePicker
                value={injuryDateJalali}
                onChange={val => {
                  if (!val || Array.isArray(val)) return;
                  setInjuryDateJalali(val.format('YYYY/MM/DD'));
                }}
                calendar={persian}
                locale={persian_fa}
                format="YYYY/MM/DD"
                calendarPosition="bottom-right"
                editable={false}
                containerClassName="w-full"
                inputClass="w-full min-h-10 px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs font-bold text-[#0F172A] text-center cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1.5">فاز شروع بازتوانی</label>
              <select
                value={currentPhase}
                onChange={e => setCurrentPhase(Number(e.target.value))}
                className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold"
              >
                {[1, 2, 3, 4].map(p => (
                  <option key={p} value={p}>
                    {REHAB_PHASE_LABELS[p].title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Red Flags Checklist */}
          <div className="space-y-2.5 rounded-xl bg-[#FFFBEB] border border-amber-200/80 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0" />
              <span>چک‌لیست ایمنی پرچم‌های قرمز (Red Flags):</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CLINICAL_RED_FLAGS.map(flag => {
                const checked = redFlags.includes(flag);
                return (
                  <label
                    key={flag}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#FEF2F2] border-rose-300 text-[#DC2626] font-bold'
                        : 'bg-white border-[#E2E8F0] text-[#475569]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRedFlag(flag)}
                      className="accent-[#DC2626]"
                    />
                    <span>{flag}</span>
                  </label>
                );
              })}
            </div>

            {redFlags.length > 0 && (
              <div
                role="alert"
                className="rounded-xl bg-[#FEF2F2] border border-rose-300 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#DC2626]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-black">توصیه به ارجاع پزشکی / فیزیوتراپی: </strong>
                  <span>
                    به دلیل وجود پرچم قرمز بالینی، پیش از شروع یا افزایش بار تمرینی، ارزیابی توسط پزشک ورزشی یا فیزیوتراپیست توصیه می‌شود.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-[#334155] mb-1.5">شرح بالینی و یادداشت مربی</label>
            <textarea
              rows={3}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="شرح چگونگی وقوع آسیب، محدودیت‌های فعلی، تشخیص پزشک یا فیزیوتراپیست..."
              className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
            <button
              type="button"
              onClick={() => onChangeSubTab('cases')}
              className="min-h-10 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#475569] text-xs font-bold cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={savingAction}
              className="min-h-10 px-5 py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{savingAction ? 'در حال ثبت...' : 'ثبت پرونده و ورود به پایش'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Delete Case Confirm Modal (from list) */}
      {confirmDeleteCase && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => !savingAction && setConfirmDeleteCase(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xl space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-sm font-black text-[#0F172A]">حذف پرونده بازتوانی</h3>
              <p className="text-xs text-[#475569] leading-6">
                آیا از حذف کامل پرونده «{confirmDeleteCase.athleteName}» ({confirmDeleteCase.bodyRegion}) و تمام لاگ‌های پایش آن اطمینان دارید؟
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={savingAction}
                onClick={() => setConfirmDeleteCase(null)}
                className="min-h-9 px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-bold text-[#475569] cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={savingAction}
                onClick={handleConfirmDeleteCase}
                className="min-h-9 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                {savingAction ? 'در حال حذف...' : 'بله، حذف شود'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
