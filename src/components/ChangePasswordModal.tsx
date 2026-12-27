import {FormEvent, useState} from 'react';
import {CheckCircle2, KeyRound, X} from 'lucide-react';
import {changePassword} from '../lib/api';

export function ChangePasswordModal({onClose}: {onClose: () => void}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<{type: 'error' | 'success'; text: string} | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 12) return setMessage({type: 'error', text: 'رمز جدید باید حداقل ۱۲ نویسه باشد.'});
    if (newPassword !== confirmPassword) return setMessage({type: 'error', text: 'تکرار رمز جدید یکسان نیست.'});
    setSubmitting(true);
    setMessage(null);
    try {
      await changePassword(currentPassword, newPassword);
      setMessage({type: 'success', text: 'رمز عبور با موفقیت تغییر کرد.'});
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (error) {
      setMessage({type: 'error', text: error instanceof Error ? error.message : 'تغییر رمز ناموفق بود.'});
    } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm p-4 flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="change-password-title">
      <div className="w-[calc(100%-1.5rem)] sm:w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white rounded-2xl sm:rounded-3xl shadow-2xl">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6B00] flex items-center justify-center"><KeyRound className="w-5 h-5" /></div><div><h2 id="change-password-title" className="font-black text-slate-900">تغییر رمز عبور</h2><p className="text-xs text-slate-500">رمز فعلی و رمز جدید را وارد کنید</p></div></div>
          <button onClick={onClose} className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center" aria-label="بستن"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          {message && <div role="status" className={`p-3 rounded-xl text-xs font-bold ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>{message.text}</div>}
          <label className="block text-xs font-bold text-slate-700">رمز فعلی<input type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className="mt-1.5 w-full min-h-12 rounded-xl border border-slate-300 px-3 outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-100" required /></label>
          <label className="block text-xs font-bold text-slate-700">رمز جدید<input type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="mt-1.5 w-full min-h-12 rounded-xl border border-slate-300 px-3 outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-100" minLength={12} required /></label>
          <label className="block text-xs font-bold text-slate-700">تکرار رمز جدید<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="mt-1.5 w-full min-h-12 rounded-xl border border-slate-300 px-3 outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-100" minLength={12} required /></label>
          <button disabled={submitting} className="w-full min-h-12 rounded-xl bg-[#FF6B00] text-white font-black disabled:opacity-60 flex items-center justify-center gap-2"><CheckCircle2 className="w-4 h-4" />{submitting ? 'در حال ثبت...' : 'ثبت رمز جدید'}</button>
        </form>
      </div>
    </div>
  );
}
