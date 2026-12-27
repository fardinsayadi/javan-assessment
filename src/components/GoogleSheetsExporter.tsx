import React, { useState } from 'react';
import { AthleteData } from '../types/fitness';
import { downloadExcelAssessment, downloadCsvFile } from '../utils/excelExporter';
import { FileSpreadsheet, Download, Copy, Check, ExternalLink, HelpCircle, Table, Sparkles } from 'lucide-react';

interface GoogleSheetsExporterProps {
  athletes: AthleteData[];
}

export const GoogleSheetsExporter: React.FC<GoogleSheetsExporterProps> = ({ athletes }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [targetRow, setTargetRow] = useState<number>(2);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Google Sheets formula templates based on column layout
  const sheetsFormulas = [
    {
      id: 'bmi',
      name: 'فرمول BMI (شاخص توده بدنی)',
      colName: 'ستون H (BMI)',
      formula: `=ROUND(E${targetRow}/((D${targetRow}/100)^2), 2)`,
      desc: `محاسبه وزن (ستون E) تقسیم بر مجذور قد به متر (ستون D).`
    },
    {
      id: 'whr',
      name: 'فرمول WHR (نسبت کمر به باسن)',
      colName: 'ستون I (WHR)',
      formula: `=ROUND(F${targetRow}/G${targetRow}, 2)`,
      desc: `محاسبه دور کمر (ستون F) تقسیم بر دور باسن (ستون G).`
    },
    {
      id: '1rm',
      name: 'فرمول تخمین 1RM پویا (وزنه × تکرار)',
      colName: 'ستون N (1RM)',
      formula: `=IF(L${targetRow}<=1, M${targetRow}, ROUND(AVERAGE(M${targetRow}*(1+L${targetRow}/30), M${targetRow}/(1.0278-0.0278*L${targetRow})), 1))`,
      desc: `میانگین فرمول‌های Epley و Brzycki بر مبنای بیشترین وزنه (ستون M) و حداکثر تکرار (ستون L).`
    },
    {
      id: 'cindy',
      name: 'فرمول تکرار کل پروتکل Cindy (توان هوازی / متابولیک)',
      colName: 'ستون O (Cindy Reps)',
      formula: `=ROUND(Rounds*30 + ExtraReps, 0)`,
      desc: `محاسبه مجموع تکرارهای ۲۰ دقیقه AMRAP (هر راند شامل ۵ بارفیکس، ۱۰ شنا، ۱۵ اسکوات = ۳۰ تکرار).`
    },
    {
      id: 'ybalance_r',
      name: 'فرمول Y-Balance Composite راست',
      colName: 'ستون Y (YB Right %)',
      formula: `=ROUND(((S${targetRow}+U${targetRow}+W${targetRow})/(3*Q${targetRow}))*100, 1)`,
      desc: `مجموع ۳ جهت دسترسی راست (S, U, W) تقسیم بر ۳ برابر طول اندام راست (Q) ضرب در ۱۰۰.`
    },
    {
      id: 'ybalance_l',
      name: 'فرمول Y-Balance Composite چپ',
      colName: 'ستون Z (YB Left %)',
      formula: `=ROUND(((T${targetRow}+V${targetRow}+X${targetRow})/(3*R${targetRow}))*100, 1)`,
      desc: `مجموع ۳ جهت دسترسی چپ (T, V, X) تقسیم بر ۳ برابر طول اندام چپ (R) ضرب در ۱۰۰.`
    },
    {
      id: 'asymmetry',
      name: 'فرمول عدم تقارن قدامی (Anterior Asymmetry)',
      colName: 'ستون AA (عدم تقارن)',
      formula: `=ROUND(ABS(S${targetRow}-T${targetRow}), 1)`,
      desc: `قدر مطلق اختلاف قدامی راست (S) و چپ (T) بر حسب سانتی‌متر.`
    }
  ];

  return (
    <div className="space-y-6">
      {/* 1. Quick Download Center Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-bold">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                مرکز دانلود و سازوکار خروجی اکسل و گوگل شیت
              </h2>
              <p className="text-xs text-slate-500">
                دانلود مستقیم فایل اکسل با فرمول‌های زنده یا کپی فرمول‌ها برای Google Sheets
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => downloadCsvFile(athletes)}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span>دانلود فرمت CSV ({athletes.length} رکورد)</span>
            </button>

            <button
              onClick={() => downloadExcelAssessment(athletes)}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-orange-500/20"
            >
              <Download className="w-4 h-4" />
              <span>دانلود فایل کامل اکسل (.xlsx) با فرمول‌ها</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900 leading-relaxed">
          <strong className="block mb-1">ویژگی‌های فایل اکسل دانلودی:</strong>
          • شامل شیت اختصاصی داده‌های آزمودنی‌ها با سلول‌های فرمول زنده (Excel Live Formulas).<br />
          • شامل امتیاز هفت حرکت، مجموع، عدم‌تقارن و تحلیل اولویت‌دار FMS.<br />
          • شامل شیت دوم به عنوان «راهنمای هنجارها و فرمول‌ها» برای استفاده مربیان و محققان علوم ورزشی.<br />
          • سازگار کامل با نرم‌افزارهای Microsoft Excel، Google Sheets، Apple Numbers و LibreOffice.
        </div>
      </div>

      {/* 2. Google Sheets Ready Formulas */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <Table className="w-4 h-4 text-blue-600" />
              <span>فرمول‌های آماده کپی برای Google Sheets و Excel</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              فرمول‌های زیر را مستقیماً در شیت گوگل یا اکسل خود کپی و جای‌گذاری (Paste) کنید.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-semibold">شماره سطر آزمودنی در شیت:</span>
            <input
              type="number"
              min="2"
              max="500"
              value={targetRow}
              onChange={(e) => setTargetRow(Number(e.target.value) || 2)}
              className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sheetsFormulas.map((item) => (
            <div key={item.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-800">{item.name}</span>
                  <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {item.colName}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mb-2.5 leading-tight">{item.desc}</p>
                
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono text-xs text-slate-900 dir-ltr text-left overflow-x-auto select-all">
                  {item.formula}
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200/60 flex justify-end">
                <button
                  onClick={() => handleCopy(item.id, item.formula)}
                  className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors"
                >
                  {copiedKey === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">کپی شد!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>کپی فرمول</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Step-by-Step Instructions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-slate-500" />
          <span>راهنمای گام‌به‌گام ساخت اکسل و اتصال به Google Sheets</span>
        </h3>

        <ol className="space-y-2.5 text-xs text-slate-600 list-decimal list-inside leading-relaxed">
          <li>
            <strong className="text-slate-800">دانلود فایل آماده:</strong> ابتدا دکمه <span className="text-emerald-700 font-bold">«دانلود فایل کامل اکسل (.xlsx)»</span> در بالای صفحه را بزنید تا فایل آماده با تمامی سرستون‌ها و ساختار دانلود شود.
          </li>
          <li>
            <strong className="text-slate-800">آپلود در Google Sheets:</strong> وارد <a href="https://sheets.google.com" target="_blank" rel="noreferrer" className="text-blue-600 underline font-bold inline-flex items-center gap-0.5">Google Sheets <ExternalLink className="w-3 h-3 inline" /></a> شوید، از منوی File گزینه Import و سپس Upload را انتخاب کنید.
          </li>
          <li>
            <strong className="text-slate-800">محاسبات خودکار:</strong> به محض ورود هر آزمودنی، فرمول‌ها به طور خودکار مقادیر BMI، WHR، 1RM، Queen's College و Y-Balance را محاسبه و در ستون‌های مربوطه درج می‌کنند.
          </li>
          <li>
            <strong className="text-slate-800">گسترش فرمول‌ها برای سطرهای جدید:</strong> برای اضافه کردن آزمودنی‌های بیشتر در اکسل یا گوگل شیت، کافیست مربع کوچک گوشه پایین-راست سلول‌های فرمول را به سمت پایین درگ (Drag) کنید.
          </li>
        </ol>
      </div>
    </div>
  );
};
