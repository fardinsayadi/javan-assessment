import React from 'react';
import { BookOpen, Activity, Heart, Dumbbell, Sparkles, Scale, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  ACSM_CURLUP_NORMS,
  ACSM_PUSHUP_NORMS,
  AcsmAgeGroup,
  getRelativeStrengthCutoffs,
  STRENGTH_AGE_FACTORS,
} from '../utils/normativeStandards';

const AGE_GROUPS: AcsmAgeGroup[] = ['20-29', '30-39', '40-49', '50-59', '60+'];

export const NormsGuide: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Introduction Hero */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center text-white font-bold">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              سازوکار علمی ارزیابی آمادگی جسمانی و جداول هنجارهای استاندارد
            </h2>
            <p className="text-xs text-slate-500">
              ترکیبی از فرمول‌های معتبر و برآوردهای داخلی؛ مناسب پایش ورزشی، نه تشخیص پزشکی
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed mt-2">
          این سازوکار ارزیابی چندبعدی با ترکیب ۶ شاخص اصلی (ترکیب بدنی، استقامت عضلانی بالاتنه، پایداری تنه و Core، قدرت بیشینه، ظرفیت هوازی و تعادل عصبی-عضلانی)، تصویر دقیقی از سطح آمادگی جسمانی، توان بیومکانیکی و ریسک آسیب‌های اسکلتی-عضلانی فرد ارائه می‌دهد.
        </p>
      </div>

      {/* Functional Movement Screen scoring guide */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-9 h-9 bg-[#172033] rounded-xl flex items-center justify-center text-white shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">معیارهای مرجع امتیازدهی FMS</h3>
            <p className="text-xs text-slate-500 leading-5 mt-1">
              در FMS معیار اصلی، کیفیت اجرای الگو با مقیاس صفر تا سه است؛ این سیستم به‌جای جدول نرم سنی یا جنسی به کار می‌رود.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          {[
            {score: '۳', title: 'اجرای کامل', description: 'اجرای الگو طبق دستور، بدون جبران حرکتی و بدون درد', cardClass: 'bg-emerald-50 border-emerald-200', scoreClass: 'bg-emerald-600'},
            {score: '۲', title: 'اجرا با جبران', description: 'تکمیل حرکت بدون درد، اما با جبران یا نسخه ساده‌شده', cardClass: 'bg-blue-50 border-blue-200', scoreClass: 'bg-blue-600'},
            {score: '۱', title: 'ناتوانی در اجرا', description: 'فرد الگوی حرکتی را طبق معیار آزمون کامل نمی‌کند', cardClass: 'bg-amber-50 border-amber-200', scoreClass: 'bg-amber-600'},
            {score: '۰', title: 'وجود درد', description: 'درد هنگام الگو یا مثبت‌شدن تست پاک‌سازی مرتبط', cardClass: 'bg-rose-50 border-rose-200', scoreClass: 'bg-rose-600'},
          ].map(({score, title, description, cardClass, scoreClass}) => (
            <div key={score} className={`rounded-2xl border p-3 ${cardClass}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-white ${scoreClass}`}>{score}</span>
                <strong className="text-xs text-slate-900">{title}</strong>
              </div>
              <p className="text-[11px] leading-5 text-slate-600">{description}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
            <strong className="text-slate-900 block mb-2">هفت الگوی آزمون</strong>
            <ol className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-slate-600 list-decimal list-inside leading-6">
              <li><span dir="ltr">Deep Squat</span></li>
              <li><span dir="ltr">Hurdle Step</span></li>
              <li><span dir="ltr">Inline Lunge</span></li>
              <li><span dir="ltr">Shoulder Mobility</span></li>
              <li><span dir="ltr">Active Straight Leg Raise</span></li>
              <li><span dir="ltr">Trunk Stability Push-Up</span></li>
              <li><span dir="ltr">Rotary Stability</span></li>
            </ol>
          </div>
          <div className="rounded-2xl bg-orange-50/60 border border-orange-100 p-4">
            <strong className="text-slate-900 block mb-2">محاسبه و تفسیر عملی</strong>
            <ul className="space-y-1.5 text-slate-600 list-disc list-inside leading-5">
              <li>در حرکات دوطرفه، امتیاز پایین‌تر وارد مجموع می‌شود.</li>
              <li>مجموع نهایی هفت حرکت از ۲۱ محاسبه می‌شود.</li>
              <li>درد، امتیاز حرکت مرتبط را صفر می‌کند و باید برای بررسی تخصصی ارجاع شود.</li>
              <li>عدم تقارن یا امتیاز ۱، اولویت تمرین اصلاحی را مشخص می‌کند.</li>
              <li>امتیاز ۱۴ یا کمتر فقط یک پرچم غربالگری تاریخی است و تشخیص پزشکی یا مرز قطعی آسیب نیست.</li>
            </ul>
          </div>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-2 text-[11px]">
          <a href="https://www.functionalmovement.com/files/Articles/335a_PBPreCon2014.pdf" target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">برگه امتیازدهی رسمی FMS</a>
          <span className="hidden sm:inline text-slate-300">•</span>
          <a href="https://www.functionalmovement.com/articles/138/tips_on_using_and_documenting_the_scores_on_the_functional_movement_screen_score_sheet" target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">راهنمای رسمی ثبت امتیاز</a>
        </div>

        <p className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-rose-700 bg-rose-50 border border-rose-100 rounded-xl p-3">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          FMS یک غربالگری حرکتی است و جایگزین معاینه، تشخیص یا درمان پزشکی نیست.
        </p>
      </div>

      {/* 1. Three-Layer Clinical & Normative Evaluation Architecture */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
        <h3 className="text-sm font-bold text-[#1E40AF] flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          <span>سازوکار سه‌لایه ارزیابی بالینی و نرمال‌بندی استاندارد (منابع معتبر علمی)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
            <span className="text-xs font-bold text-[#0F172A] block mb-1">۱. لایه غربالگری ریسک (Traffic Light)</span>
            <p className="text-[11px] text-[#475569] leading-relaxed">
              فقط بر پایه <strong>FMS (Cook et al.)</strong> و <strong>Y-Balance (Plisky et al.)</strong> محاسبه می‌شود و هرگز با امتیازهای عملکردی (قدرت، استقامت یا توان کاری) جمع یا میانگین‌گیری نمی‌شود.
            </p>
          </div>

          <div className="bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
            <span className="text-xs font-bold text-[#0F172A] block mb-1">۲. لایه نرمال‌بندی عملکردی (سن و جنس)</span>
            <p className="text-[11px] text-[#475569] leading-relaxed">
              هر فاکتور عملکردی به‌صورت مستقل با جداول مرجع <strong>WHO</strong> (ترکیب بدنی)، <strong>ACSM</strong> (استقامت عضلانی در رده‌های سنی ۲۰ تا ۶۰+)، <strong>NSCA / ExRx</strong> (قدرت نسبی 1RM به تفکیک حرکت) و <strong>پروتکل Cindy</strong> (استقامت متابولیک) مقایسه می‌شود.
            </p>
          </div>
        </div>

        {/* Standard Reference Scales */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <span className="text-xs font-bold text-[#0F172A] block">الف) سطوح چراغ‌راهنمایی غربالگری (FMS / Y-Balance):</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="p-2.5 bg-[#ECFDF5] border border-emerald-200 rounded-xl">
                <span className="font-extrabold text-[#059669] block">سبز (بدون هشدار)</span>
                <p className="text-[10px] text-[#047857] mt-0.5">FMS &gt; 14 بدون ۰/۱/عدم تقارن و Y-B ≥ 94% با Δ ≤ 4cm</p>
              </div>
              <div className="p-2.5 bg-[#FFFBEB] border border-amber-200 rounded-xl">
                <span className="font-extrabold text-[#D97706] block">زرد (نیاز به توجه)</span>
                <p className="text-[10px] text-[#B45309] mt-0.5">FMS ≤ 14 (بدون ۰/۱) یا Y-Balance بین ۸۹٪ تا ۹۴٪</p>
              </div>
              <div className="p-2.5 bg-[#FEF2F2] border border-rose-200 rounded-xl">
                <span className="font-extrabold text-[#DC2626] block">قرمز (هشدار ریسک)</span>
                <p className="text-[10px] text-[#B91C1C] mt-0.5">نمره ۰/۱ یا عدم تقارن FMS، یا Y-B &lt; 89% / Δ &gt; 4cm</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-[#0F172A] block">ب) رده‌بندی ۵ سطحی هنجاری عملکرد (ACSM و NSCA/ExRx):</span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-center text-[10px]">
              <div className="p-2 bg-[#FEF2F2] border border-rose-200 rounded-lg">
                <span className="font-bold text-[#DC2626] block">ضعیف</span>
                <span className="text-[#64748B] block mt-0.5">مبتدی</span>
              </div>
              <div className="p-2 bg-[#FFFBEB] border border-amber-200 rounded-lg">
                <span className="font-bold text-[#D97706] block">متوسط</span>
                <span className="text-[#64748B] block mt-0.5">نوسا</span>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-bold text-[#0F172A] block">خوب</span>
                <span className="text-[#64748B] block mt-0.5">متوسط</span>
              </div>
              <div className="p-2 bg-blue-50 border border-blue-200 rounded-lg">
                <span className="font-bold text-[#1E40AF] block">بسیار خوب</span>
                <span className="text-[#64748B] block mt-0.5">پیشرفته</span>
              </div>
              <div className="p-2 bg-[#ECFDF5] border border-emerald-200 rounded-lg">
                <span className="font-bold text-[#059669] block">عالی</span>
                <span className="text-[#64748B] block mt-0.5">نخبه</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Detailed Protocols & Norms Tables */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Table: Body Composition (BMI & WHR) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Scale className="w-4 h-4 text-blue-600" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              ۱. هنجارهای ترکیب بدنی (BMI & WHR)
            </h4>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <span className="font-bold text-slate-700 block mb-1">دسته‌بندی BMI (سازمان بهداشت جهانی):</span>
              <ul className="space-y-1 text-slate-600 text-[11px] list-disc list-inside">
                <li><strong className="text-slate-800">زیر ۱۸.۵:</strong> کم‌وزن (Underweight)</li>
                <li><strong className="text-slate-800">۱۸.۵ تا ۲۴.۹:</strong> وزن طبیعی و ایده‌آل (Normal)</li>
                <li><strong className="text-slate-800">۲۵.۰ تا ۲۹.۹:</strong> اضافه وزن (Overweight)</li>
                <li><strong className="text-slate-800">۳۰.۰ و بالاتر:</strong> چاقی (Obesity)</li>
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <span className="font-bold text-slate-700 block mb-1">دسته‌بندی نسبت کمر به باسن (WHR):</span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-slate-50 p-2 rounded-lg">
                  <span className="font-bold text-blue-700 block">آقایان:</span>
                  <span>کم‌خطر: کمتر از ۰.۹۰</span><br />
                  <span>متوسط: ۰.۹۰ تا ۰.۹۵</span><br />
                  <span>پرخطر: بیشتر از ۰.۹۵</span>
                </div>
                <div className="bg-slate-50 p-2 rounded-lg">
                  <span className="font-bold text-purple-700 block">بانوان:</span>
                  <span>کم‌خطر: کمتر از ۰.۸۰</span><br />
                  <span>متوسط: ۰.۸۰ تا ۰.۸۵</span><br />
                  <span>پرخطر: بیشتر از ۰.۸۵</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Table: Muscular Endurance (Push-ups & Curl-ups & Plank) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-emerald-600" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              ۲. استقامت عضلانی و عضلات مرکزی
            </h4>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="font-bold text-slate-700 block mb-1.5">جدول رده‌بندی سنی شنا سوئدی (مرجع: ACSM · حد «خوب» تا «عالی»):</span>
              <div className="w-full overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[340px] text-right border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-1.5 px-2">رده سنی</th>
                      <th className="py-1.5 px-2">مردان (خوب / عالی)</th>
                      <th className="py-1.5 px-2">زنان (خوب / عالی)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {AGE_GROUPS.map(g => (
                      <tr key={`pu-${g}`}>
                        <td className="py-1 px-2 ltr-metric font-bold text-slate-800">{g}</td>
                        <td className="py-1 px-2 ltr-metric text-slate-600">{ACSM_PUSHUP_NORMS.male[g][1]} / {ACSM_PUSHUP_NORMS.male[g][3]}+</td>
                        <td className="py-1 px-2 ltr-metric text-slate-600">{ACSM_PUSHUP_NORMS.female[g][1]} / {ACSM_PUSHUP_NORMS.female[g][3]}+</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="font-bold text-slate-700 block mb-1.5">جدول رده‌بندی سنی درازنشست / عضلات مرکزی (مرجع: ACSM · حد «خوب» تا «عالی»):</span>
              <div className="w-full overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[340px] text-right border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-1.5 px-2">رده سنی</th>
                      <th className="py-1.5 px-2">مردان (خوب / عالی)</th>
                      <th className="py-1.5 px-2">زنان (خوب / عالی)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {AGE_GROUPS.map(g => (
                      <tr key={`cu-${g}`}>
                        <td className="py-1 px-2 ltr-metric font-bold text-slate-800">{g}</td>
                        <td className="py-1 px-2 ltr-metric text-slate-600">{ACSM_CURLUP_NORMS.male[g][1]} / {ACSM_CURLUP_NORMS.male[g][3]}+</td>
                        <td className="py-1 px-2 ltr-metric text-slate-600">{ACSM_CURLUP_NORMS.female[g][1]} / {ACSM_CURLUP_NORMS.female[g][3]}+</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Table: Maximal Strength (Dynamic Weight x Reps -> 1RM, Age- & Exercise-Stratified) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Dumbbell className="w-4 h-4 text-violet-600" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              ۳. قدرت بیشینه نسبی 1RM بر اساس حرکت، جنسیت و رده سنی (NSCA / ExRx)
            </h4>
          </div>

          <div className="space-y-3 text-xs">
            <p className="text-[11px] text-slate-600 leading-relaxed">
              تخمین 1RM از روی بیشترین وزنه (W) و حداکثر تکرار (R) محاسبه شده و بر اساس حرکت (پرس سینه، اسکوات، ددلیفت)، جنسیت و ضریب تعدیل سنی در ۵ سطح <strong>مبتدی، نوسا، متوسط، پیشرفته و نخبه</strong> رده‌بندی می‌شود.
            </p>
            <div className="bg-slate-50 p-2.5 rounded-lg font-mono text-[11px] dir-ltr text-left">
              <strong>Epley:</strong> 1RM = W × (1 + R / 30)<br />
              <strong>Brzycki:</strong> 1RM = W / (1.0278 − 0.0278 × R)
            </div>
            <div className="w-full overflow-x-auto -mx-1 px-1">
              <table className="w-full min-w-[460px] text-right border-collapse text-[10px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-1.5 px-2">رده سنی (ضریب)</th>
                    <th className="py-1.5 px-2">پرس سینه (پیشرفته · م/ز)</th>
                    <th className="py-1.5 px-2">اسکوات (پیشرفته · م/ز)</th>
                    <th className="py-1.5 px-2">ددلیفت (پیشرفته · م/ز)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {AGE_GROUPS.map(g => {
                    const bm = getRelativeStrengthCutoffs('bench', 'male', g)[2];
                    const bf = getRelativeStrengthCutoffs('bench', 'female', g)[2];
                    const sm = getRelativeStrengthCutoffs('squat', 'male', g)[2];
                    const sf = getRelativeStrengthCutoffs('squat', 'female', g)[2];
                    const dm = getRelativeStrengthCutoffs('deadlift', 'male', g)[2];
                    const df = getRelativeStrengthCutoffs('deadlift', 'female', g)[2];
                    return (
                      <tr key={`str-${g}`}>
                        <td className="py-1 px-2 ltr-metric font-bold text-slate-800">{g} ({Math.round(STRENGTH_AGE_FACTORS[g] * 100)}%)</td>
                        <td className="py-1 px-2 ltr-metric text-slate-600">{bm}x / {bf}x</td>
                        <td className="py-1 px-2 ltr-metric text-slate-600">{sm}x / {sf}x</td>
                        <td className="py-1 px-2 ltr-metric text-slate-600">{dm}x / {df}x</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Table: Metabolic Endurance (Cindy) & Screening (FMS / Y-Balance) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Heart className="w-4 h-4 text-rose-600" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              ۴. استقامت متابولیک (Cindy) و غربالگری ریسک (FMS · Plisky)
            </h4>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="font-bold text-slate-700 block mb-1">پروتکل Cindy (۲۰ دقیقه AMRAP — مجموع تکرار و سطح عملکردی):</span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                هر راند شامل ۵ بارفیکس، ۱۰ شنا سوئدی و ۱۵ اسکوات آزاد (۳۰ تکرار) است. رده‌بندی مستقیم بر اساس مجموع تکرارها: <strong>مبتدی</strong> (کمتر از ۱۰ راند آقا / ۸ راند خانم)، <strong>متوسط</strong> (۱۰ تا ۱۴ راند)، <strong>خوب</strong> (۱۵ تا ۱۹ راند) و <strong>حرفه‌ای / RX</strong> (۲۰+ راند آقا / ۱۷+ راند خانم).
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="font-bold text-slate-700 block mb-1">منطق چراغ‌راهنمایی غربالگری (Cook FMS / Plisky Y-Balance):</span>
              <div className="p-2.5 bg-rose-50 rounded-lg text-[11px] text-rose-900 border border-rose-200 space-y-1">
                <div><strong>قرمز (ریسک بالا):</strong> نمره ۰ یا ۱ یا عدم تقارن در FMS · یا اختلاف قدامی Y-Balance بیش از ۴ سانتی‌متر / Composite زیر ۸۹٪.</div>
                <div><strong>زرد (نیاز به توجه):</strong> نمره کل FMS ≤ ۱۴ (بدون ۰/۱) · یا Composite Y-Balance بین ۸۹٪ تا ۹۴٪.</div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
