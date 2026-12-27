import {useEffect, useState} from 'react';
import {Download, Share2, X} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('pwa-prompt-dismissed') === '1');

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & {standalone?: boolean}).standalone);
    if (standalone) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos) setShowIosHelp(true);
    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
  }, []);

  if (dismissed || (!installEvent && !showIosHelp)) return null;

  const dismiss = () => {
    sessionStorage.setItem('pwa-prompt-dismissed', '1');
    setDismissed(true);
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') setInstallEvent(null);
  };

  return (
    <aside className="mx-4 mt-3 sm:mx-auto sm:max-w-7xl bg-slate-900 text-white rounded-2xl px-4 py-3 shadow-lg flex items-center gap-3" aria-label="نصب برنامه روی موبایل">
      <div className="w-10 h-10 shrink-0 rounded-xl bg-[#FF6B00] flex items-center justify-center">
        {showIosHelp && !installEvent ? <Share2 className="w-5 h-5" /> : <Download className="w-5 h-5" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black">نصب سامانه روی موبایل</p>
        <p className="text-[11px] text-slate-300 leading-5">
          {showIosHelp && !installEvent ? 'در Safari گزینه Share و سپس Add to Home Screen را انتخاب کنید.' : 'برای دسترسی سریع، برنامه را به صفحه اصلی گوشی اضافه کنید.'}
        </p>
      </div>
      {installEvent && (
        <button onClick={install} className="min-h-10 px-4 rounded-xl bg-[#FF6B00] text-xs font-black active:scale-95">نصب</button>
      )}
      <button onClick={dismiss} className="w-10 h-10 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center" aria-label="بستن پیام نصب">
        <X className="w-4 h-4" />
      </button>
    </aside>
  );
}
