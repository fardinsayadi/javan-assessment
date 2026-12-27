import React, { useState } from 'react';
import {
  BookOpen,
  Cloud,
  RefreshCw,
  Save,
  AlertCircle,
  LogOut,
  KeyRound,
  WifiOff,
  Users,
  User,
  HeartPulse,
  Menu,
  X,
  Dumbbell,
  LayoutDashboard,
  ClipboardList,
  Plus,
  ArrowRight,
} from 'lucide-react';
import boxJavanLogo from '../assets/images/box_javan_logo_optimized.jpg';
import { formatJalaliDateTime } from '../utils/localDrafts';
import type { RehabSubTab } from './RehabWorkspace';

export type WorkspaceContext = 'hub' | 'athlete' | 'rehab';
export type SyncStatusState = 'synced' | 'unsaved' | 'syncing' | 'error';

export type MainTab =
  | 'dashboard'
  | 'athletes'
  | 'assessment_hub'
  | 'parq'
  | 'fms'
  | 'ybalance'
  | 'posture'
  | 'biomechanics'
  | 'fitness'
  | 'periodic'
  | 'spreadsheet'
  | 'guide'
  | 'export';

interface HeaderProps {
  workspaceContext: WorkspaceContext;
  onChangeContext: (ctx: WorkspaceContext) => void;
  rehabSubTab: RehabSubTab;
  onChangeRehabSubTab: (tab: RehabSubTab) => void;
  rehabCount: number;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  athleteCount: number;
  activeAthleteName?: string;
  cloudSyncStatus?: SyncStatusState;
  lastSyncedAt?: string | null;
  unsavedCount?: number;
  userEmail?: string | null;
  onOpenChangePassword?: () => void;
  onOpenCoachManagement?: () => void;
  onLogout?: () => void;
  onSaveAndSync?: () => void;
}

const ATHLETE_CHIP_TABS: MainTab[] = ['assessment_hub', 'parq', 'fms', 'ybalance', 'posture', 'biomechanics', 'fitness', 'periodic', 'export'];

const TAB_META: Record<MainTab, { title: string; shortTitle: string; breadcrumb: string }> = {
  dashboard: { title: 'داشبورد اصلی', shortTitle: 'داشبورد', breadcrumb: 'داشبورد اصلی' },
  athletes: { title: 'لیست ورزشکاران', shortTitle: 'لیست ورزشکاران', breadcrumb: 'لیست ورزشکاران' },
  assessment_hub: { title: 'میز کار ارزیابی ورزشکار', shortTitle: 'میز کار ارزیابی', breadcrumb: 'میز کار ارزیابی' },
  parq: { title: 'غربالگری سلامت (PAR-Q+)', shortTitle: 'غربالگری سلامت', breadcrumb: 'غربالگری سلامت' },
  fms: { title: 'ارزیابی حرکتی (FMS)', shortTitle: 'ارزیابی FMS', breadcrumb: 'میز کار ارزیابی ‹ FMS' },
  ybalance: { title: 'تعادل پویا (Y-Balance)', shortTitle: 'تعادل Y-Balance', breadcrumb: 'میز کار ارزیابی ‹ Y-Balance' },
  posture: { title: 'ارزیابی ناهنجاری‌های قامتی', shortTitle: 'ناهنجاری‌های قامتی', breadcrumb: 'میز کار ارزیابی ‹ ناهنجاری‌های قامتی' },
  biomechanics: { title: 'تقارن و سنسور Gait Pro', shortTitle: 'بیومکانیک IMU', breadcrumb: 'بیومکانیک ‹ IMU' },
  fitness: { title: 'آمادگی جسمانی و عملکردی', shortTitle: 'آمادگی جسمانی', breadcrumb: 'میز کار ارزیابی ‹ آمادگی جسمانی' },
  periodic: { title: 'پایش و مقایسه دوره‌ای', shortTitle: 'پایش دوره‌ای', breadcrumb: 'میز کار ارزیابی ‹ پایش دوره‌ای' },
  spreadsheet: { title: 'جدول تعاملی ورزشکاران', shortTitle: 'جدول تعاملی', breadcrumb: 'جدول تعاملی' },
  guide: { title: 'راهنمای هنجارها', shortTitle: 'راهنمای هنجارها', breadcrumb: 'راهنمای هنجارها' },
  export: { title: 'خروجی و گزارش‌ها', shortTitle: 'خروجی و گزارش‌ها', breadcrumb: 'خروجی و گزارش‌ها' },
};

export const Header: React.FC<HeaderProps> = ({
  workspaceContext,
  onChangeContext,
  rehabSubTab,
  onChangeRehabSubTab,
  rehabCount,
  activeTab,
  setActiveTab,
  athleteCount,
  activeAthleteName,
  cloudSyncStatus = 'synced',
  lastSyncedAt = null,
  unsavedCount = 0,
  userEmail,
  onOpenChangePassword,
  onOpenCoachManagement,
  onLogout,
  onSaveAndSync,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isAthletesSectionActive =
    activeTab === 'athletes' ||
    activeTab === 'assessment_hub' ||
    activeTab === 'fitness' ||
    activeTab === 'fms' ||
    activeTab === 'ybalance' ||
    activeTab === 'posture' ||
    activeTab === 'periodic';

  const handleSelectTab = (tab: MainTab) => {
    setActiveTab(tab);
    setDrawerOpen(false);
  };

  const handleSelectContext = (ctx: WorkspaceContext) => {
    onChangeContext(ctx);
    setDrawerOpen(false);
  };

  const handleSelectRehabTab = (tab: RehabSubTab) => {
    onChangeRehabSubTab(tab);
    setDrawerOpen(false);
  };

  const headerMeta =
    workspaceContext === 'hub'
      ? { title: 'داشبورد اصلی سامانه', shortTitle: 'داشبورد اصلی', breadcrumb: 'انتخاب فضا' }
      : workspaceContext === 'rehab'
        ? rehabSubTab === 'new'
          ? { title: 'ثبت آسیب جدید', shortTitle: 'ثبت آسیب', breadcrumb: 'بازتوانی ‹ ثبت آسیب جدید' }
          : { title: 'پرونده‌های بازتوانی', shortTitle: 'پرونده‌های بازتوانی', breadcrumb: 'بازتوانی ‹ پرونده‌های بازتوانی' }
        : TAB_META[activeTab];

  const navBtnClass = (isActive: boolean) =>
    `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer border-r-[3px] text-right ${
      isActive
        ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-white font-bold'
        : 'border-transparent text-slate-300 hover:bg-white/10 hover:text-white font-medium'
    }`;

  return (
    <>
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[2px] lg:hidden cursor-pointer"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Fixed Right RTL Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-[260px] flex flex-col justify-between text-white border-l border-slate-800/80 transition-transform duration-200 lg:translate-x-0 overflow-y-auto ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ background: 'linear-gradient(180deg, #0F172A 0%, #172554 55%, #1E3A8A 100%)' }}
      >
        <div>
          {/* Brand Header */}
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/20 bg-white flex items-center justify-center shrink-0 p-0.5">
                <img src={boxJavanLogo} alt="لوگوی باکس جوان" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-white leading-tight">باکس جوان</div>
                <div className="text-[10px] text-blue-300 mt-0.5">سامانه تخصصی ارزیابی ورزشی</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="بستن منو"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Context-Aware Navigation */}
          <nav className="px-3 py-3 space-y-1" aria-label="منوی اصلی سامانه">
            {workspaceContext === 'hub' && (
              <>
                <button type="button" onClick={() => handleSelectContext('hub')} className={navBtnClass(true)}>
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>داشبورد اصلی</span>
                </button>
                <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
                  <div className="px-3 pb-1 text-[10px] font-bold text-blue-300/80">ورود سریع به فضاها</div>
                  <button type="button" onClick={() => handleSelectContext('athlete')} className={navBtnClass(false)}>
                    <Dumbbell className="w-4 h-4 shrink-0 text-[#F59E0B]" />
                    <span>ورزشکاران و آمادگی ({athleteCount})</span>
                  </button>
                  <button type="button" onClick={() => handleSelectContext('rehab')} className={navBtnClass(false)}>
                    <HeartPulse className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>بازتوانی و آسیب‌ها ({rehabCount})</span>
                  </button>
                </div>
              </>
            )}

            {workspaceContext === 'athlete' && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectContext('hub')}
                  className="w-full flex items-center gap-2 px-3 py-2 mb-2 rounded-lg text-xs font-bold text-blue-200 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  <span>بازگشت به داشبورد اصلی</span>
                </button>

                <div className="px-3 pb-1 text-[10px] font-bold text-blue-300/80">ورزشکاران و آمادگی جسمانی</div>

                <button type="button" onClick={() => handleSelectTab('athletes')} className={navBtnClass(isAthletesSectionActive)}>
                  <Users className="w-4 h-4 shrink-0" />
                  <span>ورزشکاران و ارزیابی‌ها</span>
                </button>

                <button type="button" onClick={() => handleSelectTab('guide')} className={navBtnClass(activeTab === 'guide')}>
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>راهنمای هنجارها</span>
                </button>
              </>
            )}

            {workspaceContext === 'rehab' && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectContext('hub')}
                  className="w-full flex items-center gap-2 px-3 py-2 mb-2 rounded-lg text-xs font-bold text-emerald-200 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  <span>بازگشت به داشبورد اصلی</span>
                </button>

                <div className="px-3 pb-1 text-[10px] font-bold text-emerald-300/80">بازتوانی و آسیب‌های ورزشی</div>

                <button
                  type="button"
                  onClick={() => handleSelectRehabTab('cases')}
                  className={navBtnClass(rehabSubTab === 'cases')}
                >
                  <ClipboardList className="w-4 h-4 shrink-0" />
                  <span>پرونده‌های بازتوانی</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectRehabTab('new')}
                  className={navBtnClass(rehabSubTab === 'new')}
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>ثبت آسیب جدید</span>
                </button>
              </>
            )}
          </nav>

          {/* Hybrid Sync Status Panel (3 Clear States + Manual Commit CTA) */}
          <div
            className={`mx-3 mb-3 p-3 rounded-xl border text-[11px] space-y-2 ${
              cloudSyncStatus === 'error'
                ? 'bg-rose-500/15 border-rose-400/40'
                : cloudSyncStatus === 'unsaved'
                  ? 'bg-amber-500/15 border-amber-400/40'
                  : 'bg-white/5 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-300 font-medium">وضعیت همگام‌سازی:</span>
              {cloudSyncStatus === 'error' ? (
                <span className="text-rose-300 font-bold flex items-center gap-1">
                  <WifiOff className="w-3.5 h-3.5 shrink-0" />
                  <span>خطا / آفلاین</span>
                </span>
              ) : cloudSyncStatus === 'syncing' ? (
                <span className="text-blue-300 font-bold flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
                  <span>در حال ثبت...</span>
                </span>
              ) : cloudSyncStatus === 'unsaved' ? (
                <span className="text-amber-300 font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>تغییرات ذخیره‌نشده</span>
                </span>
              ) : (
                <span className="text-emerald-300 font-bold flex items-center gap-1">
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                  <span>ذخیره شده روی سرور</span>
                </span>
              )}
            </div>

            {cloudSyncStatus === 'synced' && (
              <div className="text-[10px] text-slate-300/90 leading-4">
                آخرین ثبت موفق: <span className="font-bold text-white">{formatJalaliDateTime(lastSyncedAt)}</span>
              </div>
            )}

            {cloudSyncStatus === 'unsaved' && (
              <div className="text-[10px] text-amber-200/95 leading-4">
                پیشنویس محلی روی مرورگر ذخیره شد{unsavedCount > 0 ? ` (${unsavedCount} پرونده)` : ''}؛ برای ثبت در دیتابیس روی دکمه زیر کلیک کنید.
              </div>
            )}

            {cloudSyncStatus === 'error' && (
              <div className="text-[10px] text-rose-200 leading-4">
                ارتباط با سرور برقرار نشد؛ داده‌ها به‌صورت امن در پیشنویس محلی دستگاه نگهداری شده‌اند.
              </div>
            )}

            {onSaveAndSync && (
              <button
                type="button"
                onClick={onSaveAndSync}
                disabled={cloudSyncStatus === 'syncing'}
                className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer disabled:opacity-60 ${
                  cloudSyncStatus === 'unsaved' || cloudSyncStatus === 'error'
                    ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0F172A] shadow-xs'
                    : 'bg-white/10 hover:bg-white/15 text-slate-200'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {cloudSyncStatus === 'syncing'
                    ? 'در حال ارسال به سرور...'
                    : cloudSyncStatus === 'error'
                      ? 'تلاش مجدد همگام‌سازی'
                      : 'ذخیره و همگام‌سازی با سرور'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Coach Profile & Account Actions */}
        {onLogout && (
          <div className="p-3.5 border-t border-white/10 bg-slate-950/35">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{userEmail || 'مربی باشگاه'}</div>
                <div className="text-[10px] text-slate-300">مدیریت حساب کاربری</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {onOpenCoachManagement && (
                  <button type="button" onClick={onOpenCoachManagement} title="مدیریت مربیان" className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer">
                    <Users className="w-4 h-4" />
                  </button>
                )}
                {onOpenChangePassword && (
                  <button type="button" onClick={onOpenChangePassword} title="تغییر رمز عبور" className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer">
                    <KeyRound className="w-4 h-4" />
                  </button>
                )}
                <button type="button" onClick={onLogout} title="خروج از حساب" className="p-1.5 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-white/10 cursor-pointer">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Compact Single-Row Sticky Top Header (comfortable py-3 spacing) */}
      <header className="sticky top-0 z-30 min-h-14 sm:min-h-16 bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 md:px-6 py-3 lg:pr-[284px] flex items-center">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-2 min-w-0">
          {/* RTL Start (Right): Hamburger (mobile) + Page Title & subtle Breadcrumb (web) */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50 cursor-pointer shrink-0"
              aria-label="باز کردن منو"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="hidden md:block text-[10px] font-medium text-[#64748B] truncate leading-tight">
                باکس جوان &lsaquo; <span className="text-[#1E40AF] font-semibold">{headerMeta.breadcrumb}</span>
              </div>
              <h1 className="text-xs sm:text-sm font-extrabold text-[#0F172A] truncate leading-tight">
                <span className="sm:hidden">{headerMeta.shortTitle}</span>
                <span className="hidden sm:inline">{headerMeta.title}</span>
              </h1>
            </div>
          </div>

          {/* RTL End (Left): Compact Active Athlete Chip (Athlete context only) + Sync Status Badge */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
            {workspaceContext === 'athlete' && ATHLETE_CHIP_TABS.includes(activeTab) && activeAthleteName && (
              <div
                className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-bold text-[#0F172A] max-w-[115px] sm:max-w-[170px]"
                title={`ورزشکار فعال: ${activeAthleteName}`}
              >
                <User className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
                <span className="truncate">{activeAthleteName}</span>
              </div>
            )}

            <button
              type="button"
              onClick={cloudSyncStatus === 'unsaved' || cloudSyncStatus === 'error' ? onSaveAndSync : undefined}
              disabled={cloudSyncStatus === 'syncing' || (cloudSyncStatus === 'synced')}
              title={
                cloudSyncStatus === 'unsaved'
                  ? 'کلیک برای ذخیره و همگام‌سازی با سرور'
                  : cloudSyncStatus === 'error'
                    ? 'خطا در همگام‌سازی — کلیک برای تلاش مجدد'
                    : `ذخیره شده روی سرور (${formatJalaliDateTime(lastSyncedAt)})`
              }
              className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap transition-colors ${
                cloudSyncStatus === 'unsaved'
                  ? 'bg-[#FFFBEB] hover:bg-amber-100 border-amber-300 text-[#D97706] cursor-pointer'
                  : cloudSyncStatus === 'error'
                    ? 'bg-[#FEF2F2] hover:bg-rose-100 border-rose-300 text-[#DC2626] cursor-pointer'
                    : cloudSyncStatus === 'syncing'
                      ? 'bg-blue-50 border-blue-200 text-[#1E40AF] cursor-wait'
                      : 'bg-[#ECFDF5] border-emerald-200 text-[#059669] cursor-default'
              }`}
            >
              {cloudSyncStatus === 'syncing' ? (
                <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
              ) : (
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    cloudSyncStatus === 'unsaved'
                      ? 'bg-[#F59E0B]'
                      : cloudSyncStatus === 'error'
                        ? 'bg-[#DC2626]'
                        : 'bg-[#059669]'
                  }`}
                />
              )}
              <span className="hidden sm:inline">
                {cloudSyncStatus === 'syncing'
                  ? 'در حال ثبت...'
                  : cloudSyncStatus === 'unsaved'
                    ? 'دارای تغییرات ذخیره‌نشده'
                    : cloudSyncStatus === 'error'
                      ? 'آفلاین / خطا'
                      : 'ذخیره شده'}
              </span>
              <span className="sm:hidden">
                {cloudSyncStatus === 'syncing'
                  ? 'ثبت...'
                  : cloudSyncStatus === 'unsaved'
                    ? 'ذخیره نشده'
                    : cloudSyncStatus === 'error'
                      ? 'آفلاین'
                      : 'ذخیره شده'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Context-Aware Mobile Bottom Nav */}
      <nav
        className="sm:hidden fixed inset-x-2 bottom-2 z-40 bg-[#0F172A]/95 backdrop-blur-lg border border-white/10 rounded-2xl px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-xl"
        aria-label="ناوبری موبایل"
      >
        {workspaceContext === 'hub' && (
          <div className="grid grid-cols-3 gap-1 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => handleSelectContext('hub')}
              className="min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold bg-[#F59E0B] text-[#0F172A] cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>داشبورد</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectContext('athlete')}
              className="min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-300 cursor-pointer"
            >
              <Dumbbell className="w-4 h-4" />
              <span>ورزشکاران</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectContext('rehab')}
              className="min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-300 cursor-pointer"
            >
              <HeartPulse className="w-4 h-4" />
              <span>بازتوانی</span>
            </button>
          </div>
        )}

        {workspaceContext === 'athlete' && (
          <div className="grid grid-cols-3 gap-1 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => handleSelectContext('hub')}
              className="min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-300 cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>داشبورد</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('athletes')}
              className={`min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                isAthletesSectionActive ? 'bg-[#F59E0B] text-[#0F172A]' : 'text-slate-300'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>ورزشکاران</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                activeTab === 'guide' ? 'bg-[#F59E0B] text-[#0F172A]' : 'text-slate-300'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>هنجارها</span>
            </button>
          </div>
        )}

        {workspaceContext === 'rehab' && (
          <div className="grid grid-cols-3 gap-1 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => handleSelectContext('hub')}
              className="min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-300 cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>داشبورد</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectRehabTab('cases')}
              className={`min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
                rehabSubTab === 'cases' ? 'bg-[#F59E0B] text-[#0F172A]' : 'text-slate-300'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>پرونده‌ها</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectRehabTab('new')}
              className={`min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
                rehabSubTab === 'new' ? 'bg-[#F59E0B] text-[#0F172A]' : 'text-slate-300'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>ثبت آسیب</span>
            </button>
          </div>
        )}
      </nav>
    </>
  );
};
