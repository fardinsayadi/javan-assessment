import {FormEvent, useEffect, useState} from 'react';
import {RefreshCw, ShieldCheck, UserPlus, Users, X} from 'lucide-react';
import {createCoach, fetchCoaches, ManagedCoach, updateCoach} from '../lib/api';

export function CoachManagementModal({currentCoachId, onClose}: {currentCoachId: string; onClose: () => void}) {
  const [coaches, setCoaches] = useState<ManagedCoach[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({username: '', displayName: '', password: '', role: 'coach' as 'coach' | 'head_coach'});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true); setError(null);
    try { setCoaches(await fetchCoaches()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'دریافت مربیان ناموفق بود.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError(null);
    try {
      await createCoach(form);
      setForm({username: '', displayName: '', password: '', role: 'coach'});
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'ساخت مربی ناموفق بود.'); }
    finally { setSaving(false); }
  };

  const saveCoach = async (coach: ManagedCoach, changes: Partial<ManagedCoach>) => {
    const updated = {...coach, ...changes};
    setCoaches(items => items.map(item => item.id === coach.id ? updated : item));
    try { await updateCoach(coach.id, {displayName: updated.displayName, role: updated.role, isActive: updated.isActive}); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'ویرایش مربی ناموفق بود.'); await load(); }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm sm:p-4 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="coach-management-title">
      <div className="w-[calc(100%-1.5rem)] sm:w-full max-w-3xl max-h-[90dvh] bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center"><Users className="w-5 h-5" /></div><div><h2 id="coach-management-title" className="font-black text-slate-900">مدیریت مربیان</h2><p className="text-xs text-slate-500">ایجاد حساب و کنترل سطح دسترسی</p></div></div>
          <button onClick={onClose} className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center" aria-label="بستن"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto p-4 sm:p-5 space-y-5">
          {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{error}</div>}
          <form onSubmit={submit} className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
            <div className="flex items-center gap-2 mb-3"><UserPlus className="w-4 h-4 text-[#FF6B00]" /><h3 className="text-sm font-black">افزودن مربی جدید</h3></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={form.displayName} onChange={e => setForm({...form, displayName: e.target.value})} placeholder="نام و نام خانوادگی" className="min-h-11 rounded-xl border border-slate-300 px-3" required />
              <input value={form.username} onChange={e => setForm({...form, username: e.target.value.toLowerCase()})} placeholder="نام کاربری انگلیسی" autoCapitalize="none" className="min-h-11 rounded-xl border border-slate-300 px-3 text-left" dir="ltr" pattern="[a-z0-9._-]{3,80}" required />
              <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="رمز اولیه (حداقل ۱۲ نویسه)" className="min-h-11 rounded-xl border border-slate-300 px-3" minLength={12} required />
              <select value={form.role} onChange={e => setForm({...form, role: e.target.value as 'coach' | 'head_coach'})} className="min-h-11 rounded-xl border border-slate-300 px-3"><option value="coach">مربی</option><option value="head_coach">سرمربی</option></select>
            </div>
            <button disabled={saving} className="mt-3 min-h-11 px-5 rounded-xl bg-[#FF6B00] text-white text-xs font-black disabled:opacity-60">{saving ? 'در حال ساخت...' : 'ساخت حساب مربی'}</button>
          </form>

          <section>
            <div className="flex items-center justify-between mb-3"><h3 className="text-sm font-black">حساب‌های موجود ({coaches.length})</h3><button onClick={load} className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center" aria-label="بارگذاری مجدد"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button></div>
            <div className="space-y-2">
              {coaches.map(coach => {
                const isSelf = coach.id === currentCoachId;
                return <div key={coach.id} className="rounded-2xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0"><ShieldCheck className="w-5 h-5" /></div>
                  <div className="min-w-0 flex-1"><input value={coach.displayName} onChange={e => setCoaches(items => items.map(item => item.id === coach.id ? {...item, displayName: e.target.value} : item))} onBlur={e => void saveCoach(coach, {displayName: e.target.value})} className="w-full font-bold text-sm bg-transparent outline-none border-b border-transparent focus:border-orange-300" /><p className="text-[11px] text-slate-500" dir="ltr">@{coach.username}{isSelf ? ' · حساب شما' : ''}</p></div>
                  <div className="flex items-center gap-2">
                    <select value={coach.role} disabled={isSelf} onChange={e => void saveCoach(coach, {role: e.target.value as 'coach' | 'head_coach'})} className="min-h-10 flex-1 sm:w-28 rounded-xl border border-slate-200 px-2 text-xs disabled:opacity-60"><option value="coach">مربی</option><option value="head_coach">سرمربی</option></select>
                    <button disabled={isSelf} onClick={() => void saveCoach(coach, {isActive: !coach.isActive})} className={`min-h-10 px-3 rounded-xl text-xs font-bold disabled:opacity-50 ${coach.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{coach.isActive ? 'فعال' : 'غیرفعال'}</button>
                  </div>
                </div>;
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
