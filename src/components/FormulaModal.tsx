import React from 'react';
import { FormulaExplanation } from '../types/fitness';
import { X, Copy, Check, Calculator, BookOpen } from 'lucide-react';

interface FormulaModalProps {
  isOpen: boolean;
  onClose: () => void;
  formulaList: FormulaExplanation[];
  initialSelect?: string;
}

export const FormulaModal: React.FC<FormulaModalProps> = ({
  isOpen,
  onClose,
  formulaList,
  initialSelect,
}) => {
  const [selectedFormula, setSelectedFormula] = React.useState<string>(initialSelect || formulaList[0]?.name || '');
  const [copiedFormula, setCopiedFormula] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (initialSelect) {
      const match = formulaList.find(f => f.name.toLowerCase().includes(initialSelect.toLowerCase()) || f.nameFa.includes(initialSelect));
      if (match) setSelectedFormula(match.name);
    }
  }, [initialSelect, formulaList]);

  if (!isOpen) return null;

  const current = formulaList.find(f => f.name === selectedFormula) || formulaList[0];

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFormula(text);
    setTimeout(() => setCopiedFormula(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-[calc(100%-1.5rem)] sm:w-full max-w-4xl max-h-[90dvh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#FF6B00] rounded-lg flex items-center justify-center text-white font-bold shadow-xs">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                راهنما و تشریح فرمول‌های محاسباتی اکسل
              </h2>
              <p className="text-xs text-slate-500">
                مشاهده فرمول ریاضی، فرمول اکسل / Google Sheets و گام‌های محاسبه
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden">
          
          {/* Formula Sidebar List */}
          <div className="md:col-span-4 border-l border-slate-200 p-3 bg-slate-50/50 overflow-y-auto space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 block">
              فهرست فرمول‌ها:
            </span>
            {formulaList.map((formula) => {
              const isSelected = formula.name === selectedFormula;
              return (
                <button
                  key={formula.name}
                  onClick={() => setSelectedFormula(formula.name)}
                  className={`w-full text-right px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex flex-col gap-0.5 ${
                    isSelected
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{formula.nameFa}</span>
                  <span className={`text-[10px] font-mono ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>
                    {formula.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Formula Details */}
          <div className="md:col-span-8 p-6 overflow-y-auto space-y-5 bg-white">
            {current && (
              <>
                <div>
                  <span className="text-xs font-bold text-[#FF6B00] uppercase tracking-widest block mb-1">
                    {current.name}
                  </span>
                  <h3 className="text-xl font-bold text-slate-900">
                    {current.nameFa}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {current.descriptionFa}
                  </p>
                </div>

                {/* Mathematical Formula Box */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    فرمول ریاضیاتی (Mathematical Formula):
                  </span>
                  <div className="font-mono text-sm sm:text-base font-bold text-slate-900 dir-ltr text-left bg-white p-3 rounded-lg border border-slate-200/80">
                    {current.latexFormula}
                  </div>
                </div>

                {/* Excel / Google Sheets Formula Box */}
                <div className="bg-emerald-50/60 rounded-xl p-4 border border-emerald-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase font-bold text-emerald-800">
                      فرمول اکسل و گوگل شیت (Excel / Google Sheets Formula):
                    </span>
                    <button
                      onClick={() => handleCopy(current.excelFormula)}
                      className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300"
                    >
                      {copiedFormula === current.excelFormula ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>کپی فرمول</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="font-mono text-sm font-bold text-emerald-950 dir-ltr text-left bg-white p-3 rounded-lg border border-emerald-200">
                    {current.excelFormula}
                  </div>
                </div>

                {/* Calculation on Current Athlete Data */}
                <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-200">
                  <span className="text-[10px] uppercase font-bold text-blue-800 block mb-1.5">
                    محاسبه روی داده‌های فعلی آزمودنی:
                  </span>
                  <div className="space-y-1.5 text-xs text-slate-700">
                    <div className="flex flex-wrap gap-2 mb-2">
                      {current.inputsUsed.map((inp, idx) => (
                        <span key={idx} className="bg-white px-2.5 py-1 rounded-md border border-blue-200 font-medium text-slate-800">
                          {inp}
                        </span>
                      ))}
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-blue-200">
                      <span className="text-xs text-slate-500 block mb-0.5">نتیجه خروجی:</span>
                      <span className="text-base font-bold text-blue-900 font-mono">
                        {current.calculatedValue}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Normative & Standard Context */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                    <BookOpen className="w-4 h-4 text-violet-600" />
                    <span>هنجارها و معیارهای استاندارد تفسیر:</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {current.normativeContextFa}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500">
            فرمول‌های پایه معتبرند؛ هنجارها و امتیازهای این سامانه برای پایش داخلی و به‌صورت تقریبی هستند.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-900 transition-colors"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
