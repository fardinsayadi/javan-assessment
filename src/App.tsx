import React, { useEffect, useRef, useState, useMemo } from 'react';
import { ArrowRight, User } from 'lucide-react';
import { AthleteData } from './types/fitness';
import { BLANK_ATHLETE } from './data/defaultAthlete';
import { calculateAllFitnessMetrics, getFormulaExplanations } from './utils/fitnessCalculations';
import { downloadExcelAssessment, downloadCsvFile } from './utils/excelExporter';

import { Header, MainTab, SyncStatusState, WorkspaceContext } from './components/Header';
import { DualTrackDashboard } from './components/DualTrackDashboard';
import { RehabWorkspace, RehabSubTab } from './components/RehabWorkspace';
import {
  AthleteDraftRecord,
  clearAllAthleteDrafts,
  clearAthleteDraft,
  formatJalaliDateTime,
  loadAthleteDraft,
  saveAthleteDraft,
} from './utils/localDrafts';
import { AthletesListPage, NewAthleteInput } from './components/AthletesListPage';
import { AthleteAssessmentHub } from './components/AthleteAssessmentHub';
import { PosturalAssessmentForm, RehabReferralDraft } from './components/PosturalAssessmentForm';
import { AssessmentForm } from './components/AssessmentForm';
import { FmsAssessment } from './components/FmsAssessment';
import { YBalanceAssessment } from './components/YBalanceAssessment';
import { BiomechanicsSummary } from './components/BiomechanicsSummary';
import { AuthScreen, CoachUser } from './components/AuthScreen';
import { InstallPrompt } from './components/InstallPrompt';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { CoachManagementModal } from './components/CoachManagementModal';
import type { PdfReportPreset } from './components/StudentPdfReportModal';
import { deleteAthlete, fetchAllAthletes, fetchRehabCases, signOutCoach, subscribeToAuthState, syncAthletes } from './lib/api';
import { todayLocalIso } from './lib/formatFa';

const InteractiveSpreadsheet = React.lazy(() => import('./components/InteractiveSpreadsheet').then(m => ({ default: m.InteractiveSpreadsheet })));
const NormsGuide = React.lazy(() => import('./components/NormsGuide').then(m => ({ default: m.NormsGuide })));
const GoogleSheetsExporter = React.lazy(() => import('./components/GoogleSheetsExporter').then(m => ({ default: m.GoogleSheetsExporter })));
const FormulaModal = React.lazy(() => import('./components/FormulaModal').then(m => ({ default: m.FormulaModal })));
const PeriodicAssessmentManager = React.lazy(() => import('./components/PeriodicAssessmentManager').then(m => ({ default: m.PeriodicAssessmentManager })));
const StudentPdfReportModal = React.lazy(() => import('./components/StudentPdfReportModal').then(m => ({ default: m.StudentPdfReportModal })));
const ParqAssessmentCenter = React.lazy(() => import('./components/ParqAssessmentCenter').then(m => ({ default: m.ParqAssessmentCenter })));

const ASSESSMENT_FORM_TABS: MainTab[] = ['fitness', 'fms', 'ybalance', 'posture', 'periodic'];
const ASSESSMENT_TABS: MainTab[] = ['assessment_hub', 'fitness', 'fms', 'ybalance', 'posture', 'periodic'];

export default function App() {
  const [coach, setCoach] = useState<CoachUser | null | undefined>(undefined);
  const [athletes, setAthletes] = useState<AthleteData[]>([]);
  const [dataReady, setDataReady] = useState(false);
  const [dataLoadError, setDataLoadError] = useState<string | null>(null);
  const [dataLoadAttempt, setDataLoadAttempt] = useState(0);
  const [syncStatus, setSyncStatus] = useState<SyncStatusState>('synced');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [dirtyIds, setDirtyIds] = useState<string[]>([]);
  const [pendingDraft, setPendingDraft] = useState<AthleteDraftRecord | null>(null);
  const draftTimersRef = useRef<Record<string, number>>({});

  const [selectedId, setSelectedId] = useState<string>('');
  const [rehabCount, setRehabCount] = useState<number>(0);
  const [rehabReferralDraft, setRehabReferralDraft] = useState<RehabReferralDraft | null>(null);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);
  const [workspaceContext, setWorkspaceContext] = useState<WorkspaceContext>('hub');
  const [rehabSubTab, setRehabSubTab] = useState<RehabSubTab>('cases');
  const [activeTab, setActiveTab] = useState<MainTab>('athletes');
  const [formulaModalOpen, setFormulaModalOpen] = useState(false);
  const [activeFormulaName, setActiveFormulaName] = useState<string>('BMI');
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfReportPreset, setPdfReportPreset] = useState<PdfReportPreset>('full');
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isCoachManagementOpen, setIsCoachManagementOpen] = useState(false);

  const openPdfModal = (preset: PdfReportPreset = 'full') => {
    setPdfReportPreset(preset);
    setIsPdfModalOpen(true);
  };

  useEffect(() => subscribeToAuthState(setCoach), []);

  useEffect(() => {
    if (!coach) return;
    setDataReady(false);
    setDataLoadError(null);
    fetchAllAthletes()
      .then(list => {
        const initialList = list.length ? list : [{ ...BLANK_ATHLETE, id: `ath-${Date.now()}`, name: 'ورزشکار ۱' }];
        setAthletes(initialList);
        const firstId = initialList[0].id;
        setSelectedId('');
        setDirtyIds(list.length === 0 ? [firstId] : []);
        setSyncStatus(list.length === 0 ? 'unsaved' : 'synced');
        setLastSyncedAt(list.length > 0 ? new Date().toISOString() : null);
        setPendingDraft(null);
      })
      .catch((error: unknown) => {
        setAthletes([]);
        setSelectedId('');
        setDataLoadError(error instanceof Error ? error.message : 'دریافت اطلاعات از سرور ناموفق بود.');
        setSyncStatus('error');
      })
      .finally(() => setDataReady(true));

    fetchRehabCases()
      .then(cases => {
        setRehabCount(cases.filter(c => c.status === 'active').length);
      })
      .catch(() => {
        // Keep 0 if rehab cases fail to load initially
      });
  }, [coach, dataLoadAttempt]);

  // Warn before closing or refreshing tab when unsaved local changes exist
  useEffect(() => {
    const hasUnsaved = dirtyIds.length > 0 || syncStatus === 'unsaved' || syncStatus === 'error';
    if (!hasUnsaved) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirtyIds.length, syncStatus]);

  // Cleanup pending debounce timers on unmount
  useEffect(() => {
    return () => {
      Object.values<number>(draftTimersRef.current).forEach(t => window.clearTimeout(t));
    };
  }, []);

  // Schedule debounced (400ms) localStorage draft save for a specific athlete — zero server traffic
  const scheduleLocalDraftSave = (athleteData: AthleteData) => {
    const id = athleteData.id;
    if (!id) return;
    if (draftTimersRef.current[id]) {
      window.clearTimeout(draftTimersRef.current[id]);
    }
    draftTimersRef.current[id] = window.setTimeout(() => {
      saveAthleteDraft(id, athleteData);
      delete draftTimersRef.current[id];
    }, 400);
  };

  const markAthleteDirty = (athleteData: AthleteData) => {
    setDirtyIds(prev => (prev.includes(athleteData.id) ? prev : [...prev, athleteData.id]));
    setSyncStatus('unsaved');
    setPendingDraft(prev => (prev && prev.athleteId === athleteData.id ? null : prev));
    scheduleLocalDraftSave(athleteData);
  };

  const handleSelectAthlete = (id: string) => {
    setSelectedId(id);
    if (!dirtyIds.includes(id)) {
      const existingDraft = loadAthleteDraft(id);
      setPendingDraft(existingDraft);
    } else {
      setPendingDraft(null);
    }
  };

  const handleRestoreDraft = () => {
    if (!pendingDraft) return;
    const targetId = pendingDraft.athleteId;
    setAthletes(prev => prev.map(a => (a.id === targetId ? pendingDraft.data : a)));
    setDirtyIds(prev => (prev.includes(targetId) ? prev : [...prev, targetId]));
    setSyncStatus('unsaved');
    setPendingDraft(null);
  };

  const handleDiscardDraft = () => {
    if (!pendingDraft) return;
    clearAthleteDraft(pendingDraft.athleteId);
    setPendingDraft(null);
  };

  const selectedAthlete = athletes.find(a => a.id === selectedId) || null;
  const hasSelectedAthlete = Boolean(selectedAthlete);
  const currentAthlete = selectedAthlete || athletes[0] || BLANK_ATHLETE;

  const currentMetrics = useMemo(() => {
    return calculateAllFitnessMetrics(currentAthlete || BLANK_ATHLETE);
  }, [currentAthlete]);

  const formulaExplanations = useMemo(() => {
    return getFormulaExplanations(currentAthlete || BLANK_ATHLETE, currentMetrics);
  }, [currentAthlete, currentMetrics]);

  const handleUpdateCurrentAthlete = (partial: Partial<AthleteData>) => {
    const updatedAthlete = { ...currentAthlete, ...partial };
    setAthletes(prev => prev.map(a => (a.id === currentAthlete.id ? updatedAthlete : a)));
    markAthleteDirty(updatedAthlete);
  };

  const handleChangeWorkspaceContext = (ctx: WorkspaceContext) => {
    setWorkspaceContext(ctx);
    if (ctx === 'athlete') {
      setActiveTab('athletes');
      setSelectionNotice(null);
    }
    if (ctx === 'rehab') {
      setRehabSubTab('cases');
    }
  };

  const handleChangeActiveTab = (tab: MainTab) => {
    if ((ASSESSMENT_TABS.includes(tab) || tab === 'periodic') && !hasSelectedAthlete) {
      setSelectionNotice('لطفاً ابتدا یک ورزشکار را از لیست زیر انتخاب کنید تا فرم ارزیابی باز شود.');
      setActiveTab('athletes');
      return;
    }
    setSelectionNotice(null);
    setActiveTab(tab);
  };

  const handleStartAssessment = (id: string) => {
    handleSelectAthlete(id);
    setSelectionNotice(null);
    setActiveTab('assessment_hub');
  };

  const handleReferToRehab = (draft: RehabReferralDraft) => {
    setRehabReferralDraft(draft);
    setWorkspaceContext('rehab');
    setRehabSubTab('new');
  };

  const handleUpdateAthleteAtIndex = (index: number, updatedData: AthleteData) => {
    setAthletes(prev => {
      const next = [...prev];
      next[index] = updatedData;
      return next;
    });
    markAthleteDirty(updatedData);
  };

  const handleCreateAthlete = (input: NewAthleteInput) => {
    const newId = `ath-${Date.now()}`;
    const newAth: AthleteData = {
      ...BLANK_ATHLETE,
      id: newId,
      name: input.name,
      age: input.age,
      gender: input.gender,
      date: input.date || todayLocalIso(),
      sportRole: '',
      notes: '',
      fms: undefined,
      height: 0,
      weight: 0,
      waist: 0,
      hip: 0,
      pushUps: 0,
      curlsUp: 0,
      plankSeconds: 0,
      threeRmWeight: 0,
      cindyRounds: 0,
      cindyExtraReps: 0,
      ymcaRecoveryHeartRate: 0,
      limbLengthRight: 0,
      limbLengthLeft: 0,
      anteriorRight: 0,
      anteriorLeft: 0,
      posteromedialRight: 0,
      posteromedialLeft: 0,
      posterolateralRight: 0,
      posterolateralLeft: 0,
    };
    setAthletes(prev => [newAth, ...prev]);
    setSelectedId(newId);
    setPendingDraft(null);
    setSelectionNotice(null);
    setActiveTab('assessment_hub');
    markAthleteDirty(newAth);
  };

  const handleAddNewAthlete = () => {
    handleCreateAthlete({
      name: `ورزشکار ${athletes.length + 1}`,
      age: 25,
      gender: 'male',
      date: todayLocalIso(),
    });
  };

  const handleDeleteAthlete = async (id: string) => {
    if (athletes.length <= 1) return;
    try {
      await deleteAthlete(id);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'حذف ورزشکار ناموفق بود.');
      return;
    }
    clearAthleteDraft(id);
    setDirtyIds(prev => prev.filter(item => item !== id));
    const updated = athletes.filter(a => a.id !== id);
    setAthletes(updated);
    if (selectedId === id) {
      setSelectedId('');
      setPendingDraft(null);
    }
  };

  const handleLogout = async () => {
    if (dirtyIds.length > 0) {
      const proceed = window.confirm('تغییرات ذخیره‌نشده روی سرور وجود دارد (در پیشنویس محلی ذخیره شده است). آیا مایل به خروج هستید؟');
      if (!proceed) return;
    }
    try {
      await signOutCoach();
      setAthletes([]);
      setDirtyIds([]);
      setPendingDraft(null);
      setCoach(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'خروج از حساب ناموفق بود.');
    }
  };

  const handleSaveAndSync = async (): Promise<boolean> => {
    if (athletes.length === 0) return false;
    // Flush any pending debounced draft writes to localStorage immediately for safety
    Object.values<number>(draftTimersRef.current).forEach(t => window.clearTimeout(t));
    draftTimersRef.current = {};
    for (const id of dirtyIds) {
      const ath = athletes.find(a => a.id === id);
      if (ath) saveAthleteDraft(id, ath);
    }

    setSyncStatus('syncing');
    try {
      await syncAthletes(athletes);
      clearAllAthleteDrafts(athletes.map(a => a.id));
      setDirtyIds([]);
      setPendingDraft(null);
      setLastSyncedAt(new Date().toISOString());
      setSyncStatus('synced');
      return true;
    } catch {
      setSyncStatus('error');
      return false;
    }
  };

  const handleInspectFormula = (name: string) => {
    setActiveFormulaName(name);
    setFormulaModalOpen(true);
  };

  if (coach === undefined) {
    return <div className="min-h-dvh bg-[#0F172A] flex items-center justify-center text-white" dir="rtl">در حال بررسی نشست...</div>;
  }
  if (!coach) return <AuthScreen onSuccess={setCoach} />;
  if (!dataReady) {
    return <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center text-slate-700" dir="rtl">در حال دریافت اطلاعات ورزشکاران...</div>;
  }
  if (dataLoadError) {
    return (
      <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center p-6" dir="rtl">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-black text-[#0F172A]">اتصال به اطلاعات برقرار نشد</h1>
          <p className="mt-2 text-sm leading-7 text-[#475569]">{dataLoadError}</p>
          <button type="button" onClick={() => setDataLoadAttempt(v => v + 1)} className="mt-5 rounded-xl bg-[#F59E0B] px-5 py-2.5 text-sm font-bold text-[#0F172A] hover:bg-[#FBBF24] cursor-pointer">
            تلاش دوباره
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-hidden bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans selection:bg-[#1E40AF] selection:text-white pb-20 sm:pb-0" dir="rtl">
      <Header
        workspaceContext={workspaceContext}
        onChangeContext={handleChangeWorkspaceContext}
        rehabSubTab={rehabSubTab}
        onChangeRehabSubTab={setRehabSubTab}
        rehabCount={rehabCount}
        activeTab={activeTab}
        setActiveTab={handleChangeActiveTab}
        athleteCount={athletes.length}
        activeAthleteName={selectedAthlete?.name}
        cloudSyncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        unsavedCount={dirtyIds.length}
        userEmail={coach.displayName}
        onLogout={handleLogout}
        onOpenChangePassword={() => setIsPasswordModalOpen(true)}
        onOpenCoachManagement={coach.role === 'head_coach' ? () => setIsCoachManagementOpen(true) : undefined}
        onSaveAndSync={handleSaveAndSync}
      />
      <InstallPrompt />

      <main className="flex-1 w-full min-w-0 lg:pr-[260px]">
        <div className="max-w-7xl w-full min-w-0 mx-auto px-4 md:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5">
          {/* 0. Dual-Track Main Dashboard Hub */}
          {workspaceContext === 'hub' && (
            <DualTrackDashboard
              coachName={coach.displayName}
              athleteCount={athletes.length}
              rehabCount={rehabCount}
              onEnterAthletes={() => {
                setWorkspaceContext('athlete');
                setActiveTab('athletes');
                setSelectionNotice(null);
              }}
              onEnterRehab={() => {
                setWorkspaceContext('rehab');
                setRehabSubTab('cases');
              }}
            />
          )}

          {/* 0b. Dedicated Rehabilitation & Sports Injuries Workspace */}
          {workspaceContext === 'rehab' && (
            <RehabWorkspace
              subTab={rehabSubTab}
              onChangeSubTab={setRehabSubTab}
              athletes={athletes}
              onBackToHub={() => setWorkspaceContext('hub')}
              onRehabCountChange={setRehabCount}
              initialReferralDraft={rehabReferralDraft}
              onConsumeReferralDraft={() => setRehabReferralDraft(null)}
            />
          )}

          {/* Subtle Back-to-Hub Bar on Individual Full-Width Assessment Forms */}
          {workspaceContext === 'athlete' && ASSESSMENT_FORM_TABS.includes(activeTab) && hasSelectedAthlete && (
            <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-2 px-1 text-xs min-w-0">
              <button
                type="button"
                onClick={() => handleChangeActiveTab('assessment_hub')}
                className="inline-flex items-center gap-1.5 font-bold text-[#1E40AF] hover:text-[#1E3A8A] hover:bg-blue-50/80 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer shrink-0"
              >
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                <span>بازگشت به میز کار ورزشکار</span>
              </button>

              <div className="inline-flex items-center gap-1.5 text-[#64748B] min-w-0">
                <User className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
                <strong className="text-[#0F172A] font-extrabold truncate">
                  {currentAthlete.name || 'بدون نام'}
                </strong>
              </div>
            </div>
          )}

          {/* Local Draft Recovery Banner */}
          {workspaceContext === 'athlete' && hasSelectedAthlete && pendingDraft && pendingDraft.athleteId === currentAthlete.id && (
            <div className="bg-[#FFFBEB] border border-amber-300 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
              <div className="space-y-0.5">
                <div className="font-extrabold text-amber-900">
                  پیشنویس ذخیره‌نشده محلی برای «{pendingDraft.data.name || currentAthlete.name}» یافت شد
                </div>
                <div className="text-[11px] text-amber-800/90">
                  آخرین ذخیره خودکار در مرورگر: <strong>{formatJalaliDateTime(pendingDraft.savedAt)}</strong>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleRestoreDraft}
                  className="px-3.5 py-1.5 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0F172A] font-extrabold border border-[#D97706] transition-colors cursor-pointer"
                >
                  بازیابی پیشنویس
                </button>
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-[#475569] font-bold border border-[#E2E8F0] transition-colors cursor-pointer"
                >
                  نادیده گرفتن
                </button>
              </div>
            </div>
          )}

          {/* Athlete Workspace Views */}
          {workspaceContext === 'athlete' && (
            <>
              {/* 1. Standalone Athletes List (Default view in athlete context) */}
              {activeTab === 'athletes' && (
                <AthletesListPage
                  athletes={athletes}
                  selectedId={selectedId}
                  selectionNotice={selectionNotice}
                  onDismissNotice={() => setSelectionNotice(null)}
                  onStartAssessment={handleStartAssessment}
                  onCreateAthlete={handleCreateAthlete}
                  onDeleteAthlete={handleDeleteAthlete}
                />
              )}

              {/* 1b. Athlete Assessment Hub (3-Card Selector) */}
              {activeTab === 'assessment_hub' && hasSelectedAthlete && (
                <AthleteAssessmentHub
                  athlete={currentAthlete}
                  onBackToList={() => handleChangeActiveTab('athletes')}
                  onSelectModule={(mod) => handleChangeActiveTab(mod)}
                />
              )}

              {/* 2. Health Screening (PAR-Q+) */}
          {activeTab === 'parq' && (
            <div className="animate-fadeIn">
              <React.Suspense fallback={<div className="h-96 bg-white/60 animate-pulse rounded-2xl flex items-center justify-center text-sm text-slate-400">در حال بارگذاری مرکز غربالگری سلامت...</div>}>
                <ParqAssessmentCenter
                  athletes={athletes}
                  selectedAthleteId={currentAthlete.id}
                  coachName={coach.displayName}
                  isHeadCoach={coach.role === 'head_coach'}
                  onExportPdf={() => openPdfModal('parq')}
                />
              </React.Suspense>
            </div>
          )}

          {/* 3a. Biomechanics: FMS */}
          {activeTab === 'fms' && (
            <div className="max-w-5xl mx-auto w-full animate-fadeIn">
              <FmsAssessment
                athlete={currentAthlete}
                onChange={handleUpdateCurrentAthlete}
                onExportPdf={() => openPdfModal('fms')}
              />
            </div>
          )}

          {/* 3b. Biomechanics: Y-Balance */}
          {activeTab === 'ybalance' && (
            <div className="max-w-5xl mx-auto w-full animate-fadeIn">
              <YBalanceAssessment
                athlete={currentAthlete}
                onChange={handleUpdateCurrentAthlete}
                onInspectFormula={handleInspectFormula}
                onExportPdf={() => openPdfModal('ybalance')}
              />
            </div>
          )}

          {/* 3d. Postural Assessment + Smart Referral to Rehab */}
          {activeTab === 'posture' && hasSelectedAthlete && (
            <div className="max-w-5xl mx-auto w-full min-w-0 animate-fadeIn">
              <PosturalAssessmentForm
                athlete={currentAthlete}
                onChange={handleUpdateCurrentAthlete}
                onSaveAndSync={handleSaveAndSync}
                onReferToRehab={handleReferToRehab}
              />
            </div>
          )}

          {/* 3c. Biomechanics: Symmetry & Gait Pro IMU */}
          {activeTab === 'biomechanics' && (
            <div className="max-w-5xl mx-auto w-full animate-fadeIn">
              <BiomechanicsSummary
                athlete={currentAthlete}
                metrics={currentMetrics}
                onChange={handleUpdateCurrentAthlete}
                onExportPdf={() => openPdfModal('biomechanics')}
              />
            </div>
          )}

          {/* 4. Fitness & Performance Assessments (Full-Width Layout) */}
          {activeTab === 'fitness' && (
            <div className="max-w-5xl mx-auto w-full animate-fadeIn">
              <AssessmentForm
                athlete={currentAthlete}
                metrics={currentMetrics}
                onChange={handleUpdateCurrentAthlete}
                onInspectFormula={handleInspectFormula}
                onExportPdf={openPdfModal}
                onSaveAndSync={handleSaveAndSync}
              />
            </div>
          )}

          {/* 5. Periodic Monitoring */}
          {activeTab === 'periodic' && hasSelectedAthlete && (
            <div className="max-w-5xl mx-auto w-full min-w-0 animate-fadeIn">
              <React.Suspense fallback={<div className="h-64 bg-white/60 animate-pulse rounded-2xl flex items-center justify-center text-sm text-slate-400">در حال بارگذاری پایش دوره‌ای...</div>}>
                <PeriodicAssessmentManager
                  athlete={currentAthlete}
                  metrics={currentMetrics}
                  onUpdateAthlete={handleUpdateCurrentAthlete}
                  onExportPdf={() => openPdfModal('periodic')}
                />
              </React.Suspense>
            </div>
          )}

          {/* 6a. Interactive Spreadsheet */}
          {activeTab === 'spreadsheet' && (
            <div className="animate-fadeIn">
              <React.Suspense fallback={<div className="h-96 bg-white/60 animate-pulse rounded-2xl flex items-center justify-center text-sm text-slate-400">در حال بارگذاری جدول تعاملی...</div>}>
                <InteractiveSpreadsheet
                  athletes={athletes}
                  onUpdateAthlete={handleUpdateAthleteAtIndex}
                  onAddAthlete={handleAddNewAthlete}
                  onDeleteAthlete={handleDeleteAthlete}
                  onDownloadExcel={() => downloadExcelAssessment(athletes)}
                  onDownloadCsv={() => downloadCsvFile(athletes)}
                  onSelectAthleteForDetail={(id) => {
                    handleSelectAthlete(id);
                    setWorkspaceContext('athlete');
                    setActiveTab('fitness');
                  }}
                />
              </React.Suspense>
            </div>
          )}

          {/* 6b. Norms Guide */}
          {activeTab === 'guide' && (
            <div className="animate-fadeIn">
              <React.Suspense fallback={<div className="h-96 bg-white/60 animate-pulse rounded-2xl flex items-center justify-center text-sm text-slate-400">در حال بارگذاری راهنمای نورم‌ها...</div>}>
                <NormsGuide />
              </React.Suspense>
            </div>
          )}

          {/* 6c. Export Center */}
          {activeTab === 'export' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div>
                  <h2 className="text-sm font-black text-[#0F172A]">صدور کارنامه PDF ماژولار ورزشکار</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    ورزشکار منتخب: <strong className="text-[#0F172A]">{currentAthlete.name || 'ورزشکار'}</strong> — انتخاب گزارش جامع، تک‌ارزیابی یا انتخابی
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPdfModal('full')}
                  className="px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold transition-colors cursor-pointer shrink-0"
                >
                  باز کردن سازنده کارنامه PDF
                </button>
              </div>
              <React.Suspense fallback={<div className="h-96 bg-white/60 animate-pulse rounded-2xl flex items-center justify-center text-sm text-slate-400">در حال بارگذاری مرکز خروجی...</div>}>
                <GoogleSheetsExporter athletes={athletes} />
              </React.Suspense>
            </div>
          )}
            </>
          )}
        </div>
      </main>

      <footer className="bg-white border-t border-[#E2E8F0] py-3.5 px-6 mt-10 shrink-0 lg:pr-[284px]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#475569]">
          <div className="flex items-center gap-2 font-medium">
            <div className="w-2 h-2 rounded-full bg-[#1E40AF]"></div>
            <span className="font-bold text-[#0F172A]">سامانه تخصصی ارزیابی آمادگی جسمانی باکس جوان</span>
          </div>
          <div className="text-[11px]">
            <span>طراح و ایده‌پرداز: <strong className="text-[#0F172A]">فردین صیادی</strong></span>
          </div>
        </div>
      </footer>

      {formulaModalOpen && (
        <React.Suspense fallback={null}>
          <FormulaModal
            isOpen={formulaModalOpen}
            onClose={() => setFormulaModalOpen(false)}
            formulaList={formulaExplanations}
            initialSelect={activeFormulaName}
          />
        </React.Suspense>
      )}

      {isPdfModalOpen && (
        <React.Suspense fallback={null}>
          <StudentPdfReportModal
            athlete={currentAthlete}
            metrics={currentMetrics}
            initialPreset={pdfReportPreset}
            onClose={() => setIsPdfModalOpen(false)}
          />
        </React.Suspense>
      )}
      {isPasswordModalOpen && <ChangePasswordModal onClose={() => setIsPasswordModalOpen(false)} />}
      {isCoachManagementOpen && <CoachManagementModal currentCoachId={coach.uid} onClose={() => setIsCoachManagementOpen(false)} />}
    </div>
  );
}
