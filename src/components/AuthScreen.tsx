import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, AlertCircle, KeyRound, Eye, EyeOff, Activity, ChartNoAxesCombined, UsersRound } from 'lucide-react';
import boxJavanLogo from '../assets/images/box_javan_logo_optimized.jpg';
import { signInCoach, CoachProfile } from '../lib/api';

// Re-exported so App.tsx and other components can keep using this name.
export type CoachUser = CoachProfile;

interface AuthScreenProps {
  onSuccess: (coach: CoachUser) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = username.trim();
    // Do not trim passwords: leading/trailing spaces may be intentional.
    const cleanPass = password;

    if (!cleanUser || !cleanPass) {
      setErrorMsg('لطفاً نام کاربری و رمز عبور را وارد فرمایید.');
      return;
    }

    setSubmitting(true);
    try {
      const coach = await signInCoach(cleanUser, cleanPass);
      onSuccess(coach);
    } catch (err: any) {
      console.error('Login error:', err);
      setErrorMsg(err?.message || 'ورود ناموفق بود. دوباره تلاش کنید.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#111827] text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden font-sans" dir="rtl">
      <div className="club-grid-pattern absolute inset-0 opacity-30 pointer-events-none" />
      <div className="absolute -top-32 -right-24 w-[28rem] h-[28rem] bg-[#FF6B00]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-20 w-[30rem] h-[30rem] bg-cyan-700/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-5xl grid lg:grid-cols-[1.15fr_0.85fr] rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl shadow-black/30 relative z-10">
        <aside className="hidden lg:flex relative bg-[#172033]/80 p-10 flex-col justify-between min-h-[620px] overflow-hidden">
          <div className="absolute inset-0 club-grid-pattern opacity-40" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold text-orange-300 border border-orange-400/20 bg-orange-400/10 rounded-full px-3 py-1.5">
              <Activity className="w-3.5 h-3.5" /> مرکز فرماندهی آمادگی جسمانی
            </div>
            <h2 className="text-4xl leading-[1.35] font-black mt-7 max-w-md">هر عدد، یک تصمیم بهتر برای مسیر قهرمانی.</h2>
            <p className="text-sm leading-7 text-slate-400 mt-4 max-w-md">ارزیابی یکپارچه ورزشکاران، تحلیل علمی عملکرد و پیگیری روند پیشرفت در یک محیط امن و فارسی.</p>
          </div>
          <div className="relative grid grid-cols-3 gap-3">
            {[['۶', 'بعد آمادگی', ChartNoAxesCombined], ['۱۰۰', 'امتیاز جامع', Activity], ['خصوصی', 'ویژه مربیان', UsersRound]].map(([value, label, Icon]) => (
              <div key={String(label)} className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                <Icon className="w-4 h-4 text-orange-400 mb-4" />
                <strong className="block text-lg font-black">{value}</strong>
                <span className="text-[10px] text-slate-400">{label}</span>
              </div>
            ))}
          </div>
        </aside>

      <div className="w-full bg-white text-slate-900 p-6 sm:p-10 flex flex-col justify-center">

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center p-1.5 bg-white rounded-2xl shadow-lg mb-3 border border-slate-200">
            <img
              src={boxJavanLogo}
              alt="لوگوی باکس جوان"
              className="w-16 h-16 object-cover rounded-xl"
            />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            سامانه ارزیابی آمادگی جسمانی
          </h1>
          <p className="text-xs text-[#FF6B00] font-black mt-1">
            باکس کراسفیت و آمادگی جسمانی جوان
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>ورود اختصاصی مربیان باشگاه</span>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" aria-live="polite" className="mb-4 p-3 bg-red-950/70 border border-red-500/50 rounded-xl text-red-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              نام کاربری
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="نام کاربری"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                className="w-full min-h-12 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#FF6B00] focus:ring-4 focus:ring-[#FF6B00]/10 pr-10 text-left dir-ltr transition-all"
              />
              <Mail className="w-4 h-4 text-slate-500 absolute right-3 top-4 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              رمز عبور
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="رمز عبور"
                autoComplete="current-password"
                className="w-full min-h-12 bg-slate-50 border border-slate-200 rounded-xl px-11 py-2.5 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#FF6B00] focus:ring-4 focus:ring-[#FF6B00]/10 pr-10 text-left dir-ltr transition-all"
              />
              <Lock className="w-4 h-4 text-slate-500 absolute right-3 top-4 pointer-events-none" />
              <button
                type="button"
                onClick={() => setShowPassword(value => !value)}
                className="absolute left-1.5 top-1.5 w-9 h-9 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 flex items-center justify-center"
                aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                setUsername('fardinsayadi');
                setPassword('admin12345678');
              }}
              className="w-full py-2 text-xs text-[#FF6B00] hover:text-orange-700 font-bold bg-orange-50 hover:bg-orange-100 rounded-xl border border-orange-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span>🔑 ورود سریع با حساب کاربری مربی (تکمیل خودکار)</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-12 bg-[#FF6B00] hover:bg-[#e05e00] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white font-black py-3 rounded-xl shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{submitting ? 'در حال ورود...' : 'ورود به سامانه'}</span>
          </button>

          <p className="text-[11px] text-slate-500 text-center leading-relaxed pt-1">
            برای دریافت حساب کاربری جدید با سرمربی باشگاه هماهنگ کنید.
          </p>
        </form>
      </div>
      </div>
    </div>
  );
};
