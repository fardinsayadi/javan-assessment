import React, { useMemo, useState } from 'react';
import DatePicker, { DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import { AthleteData, PosturalAssessment, PostureSeverity } from '../types/fitness';
import { toPersianDigits } from '../lib/formatFa';
import { PostureAIScanner } from './PostureAIScanner';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  HeartPulse,
  PersonStanding,
  Printer,
  Save,
  X,
} from 'lucide-react';

export type PostureFieldKey =
  | 'forwardHead'
  | 'roundedShoulders'
  | 'kyphosis'
  | 'lordosis'
  | 'pelvicTilt'
  | 'shoulderHeightAsymmetry'
  | 'kneeAlignment'
  | 'footRotation'
  | 'spineAsymmetryScoliosis'
  | 'scapularWinging'
  | 'flatFootPronation';

export interface RehabReferralDraft {
  athleteName: string;
  athleteAge: number | null;
  athleteGender: 'male' | 'female';
  injuryDateJalali: string;
  bodyRegion: string;
  notes: string;
}

interface PostureItemDef {
  key: PostureFieldKey;
  label: string;
  bodyRegionHint: string;
  manualOnly?: boolean;
}

interface PostureSectionDef {
  id: 'sagittal' | 'anterior' | 'posterior';
  title: string;
  subtitle: string;
  items: PostureItemDef[];
}

export const POSTURE_SECTIONS: PostureSectionDef[] = [
  {
    id: 'sagittal',
    title: 'نمای جانبی (Sagittal)',
    subtitle: 'بررسی راستای سر، شانه‌ها، قوس‌های ستون فقرات و لگن',
    items: [
      { key: 'forwardHead', label: 'سر به جلو (Forward Head)', bodyRegionHint: 'شانه' },
      { key: 'roundedShoulders', label: 'شانه‌های گرد (Rounded Shoulders)', bodyRegionHint: 'شانه' },
      { key: 'kyphosis', label: 'کایفوز / پشت‌گرد (Kyphosis)', bodyRegionHint: 'کمر' },
      { key: 'lordosis', label: 'لوردوز / گودی کمر (Lordosis)', bodyRegionHint: 'کمر' },
      { key: 'pelvicTilt', label: 'تیلت لگن (قدامی / خلفی)', bodyRegionHint: 'لگن', manualOnly: true },
    ],
  },
  {
    id: 'anterior',
    title: 'نمای قدامی (Anterior)',
    subtitle: 'بررسی تقارن شانه‌ها، راستای زانوها و زاویه پاها',
    items: [
      { key: 'shoulderHeightAsymmetry', label: 'عدم تقارن ارتفاع شانه‌ها', bodyRegionHint: 'شانه' },
      { key: 'kneeAlignment', label: 'زانوی ضربدری / پرانتزی (Genu Valgum / Varum)', bodyRegionHint: 'زانو' },
      { key: 'footRotation', label: 'چرخش خارجی / داخلی پاها', bodyRegionHint: 'مچ پا' },
    ],
  },
  {
    id: 'posterior',
    title: 'نمای خلفی (Posterior)',
    subtitle: 'بررسی ستون فقرات، کتف‌ها و قوس کف پا',
    items: [
      { key: 'spineAsymmetryScoliosis', label: 'عدم تقارن ستون فقرات / اسکولیوز', bodyRegionHint: 'کمر' },
      { key: 'scapularWinging', label: 'بالی شدن کتف (Scapular Winging)', bodyRegionHint: 'شانه', manualOnly: true },
      { key: 'flatFootPronation', label: 'پرونیشن / کف پای صاف (Flat Foot)', bodyRegionHint: 'مچ پا' },
    ],
  },
];

const ALL_POSTURE_ITEMS: PostureItemDef[] = POSTURE_SECTIONS.flatMap(s => s.items);

const SEVERITY_OPTIONS: Array<{ value: PostureSeverity; label: string; activeClass: string }> = [
  { value: 'normal', label: 'طبیعی', activeClass: 'bg-[#059669] text-white border-[#059669]' },
  { value: 'mild', label: 'خفیف', activeClass: 'bg-blue-600 text-white border-blue-600' },
  { value: 'moderate', label: 'متوسط', activeClass: 'bg-[#F59E0B] text-[#0F172A] border-[#D97706]' },
  { value: 'severe', label: 'شدید', activeClass: 'bg-[#DC2626] text-white border-[#DC2626]' },
];

function todayJalaliString(): string {
  return new DateObject({ calendar: persian, locale: persian_fa }).format('YYYY/MM/DD');
}

export function summarizePosturalAssessment(posture?: PosturalAssessment) {
  if (!posture) {
    return {
      hasData: false,
      recordedCount: 0,
      followUpCount: 0,
      severeCount: 0,
      moderateCount: 0,
      dateJalali: undefined as string | undefined,
    };
  }
  let recordedCount = 0;
  let followUpCount = 0;
  let severeCount = 0;
  let moderateCount = 0;

  for (const item of ALL_POSTURE_ITEMS) {
    const val = posture[item.key];
    if (val) {
      recordedCount++;
      if (val !== 'normal') followUpCount++;
      if (val === 'severe') severeCount++;
      if (val === 'moderate') moderateCount++;
    }
  }

  const hasData = recordedCount > 0 || Boolean(posture.notes?.trim());
  return {
    hasData,
    recordedCount,
    followUpCount,
    severeCount,
    moderateCount,
    dateJalali: posture.dateJalali,
  };
}

interface PosturalAssessmentFormProps {
  athlete: AthleteData;
  onChange: (partial: Partial<AthleteData>) => void;
  onSaveAndSync?: () => Promise<boolean>;
  onReferToRehab: (draft: RehabReferralDraft) => void;
}

export const PosturalAssessmentForm: React.FC<PosturalAssessmentFormProps> = ({
  athlete,
  onChange,
  onSaveAndSync,
  onReferToRehab,
}) => {
  const posture: PosturalAssessment = athlete.posture || {};
  const dateJalali = posture.dateJalali || todayJalaliString();
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [saving, setSaving] = useState(false);
  // Ephemeral client-side Base64 scan image for immediate PDF/Print preview only (never persisted to DB)
  const [capturedScanImage, setCapturedScanImage] = useState<string | null>(null);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);

  const summary = useMemo(() => summarizePosturalAssessment(posture), [posture]);

  const updatePosture = (patch: Partial<PosturalAssessment>) => {
    onChange({
      posture: {
        ...posture,
        dateJalali: posture.dateJalali || dateJalali,
        ...patch,
      },
    });
  };

  const handleSaveOnly = async () => {
    updatePosture({ dateJalali });
    if (onSaveAndSync) {
      setSaving(true);
      try {
        await onSaveAndSync();
      } finally {
        setSaving(false);
      }
    }
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleSaveAndRefer = async () => {
    const updatedPosture: PosturalAssessment = {
      ...posture,
      dateJalali,
      needsRehabReferral: true,
    };
    onChange({ posture: updatedPosture });

    // Build automatic summary of moderate/severe findings
    const severeLabels: string[] = [];
    const moderateLabels: string[] = [];
    const mildLabels: string[] = [];
    let inferredRegion = 'کمر';
    let regionFound = false;

    for (const item of ALL_POSTURE_ITEMS) {
      const val = updatedPosture[item.key];
      if (val === 'severe') {
        severeLabels.push(item.label);
        if (!regionFound) {
          inferredRegion = item.bodyRegionHint;
          regionFound = true;
        }
      } else if (val === 'moderate') {
        moderateLabels.push(item.label);
        if (!regionFound) {
          inferredRegion = item.bodyRegionHint;
          regionFound = true;
        }
      } else if (val === 'mild') {
        mildLabels.push(item.label);
      }
    }

    const lines: string[] = [`ارجاع از ارزیابی ناهنجاری‌های قامتی (${dateJalali}):`];
    if (severeLabels.length > 0) {
      lines.push(`• موارد شدید: ${severeLabels.join('، ')}`);
    }
    if (moderateLabels.length > 0) {
      lines.push(`• موارد متوسط: ${moderateLabels.join('، ')}`);
    }
    if (severeLabels.length === 0 && moderateLabels.length === 0 && mildLabels.length > 0) {
      lines.push(`• موارد خفیف: ${mildLabels.join('، ')}`);
    }
    if (updatedPosture.notes?.trim()) {
      lines.push(`• یادداشت مربی: ${updatedPosture.notes.trim()}`);
    }

    if (onSaveAndSync) {
      setSaving(true);
      try {
        await onSaveAndSync();
      } finally {
        setSaving(false);
      }
    }

    onReferToRehab({
      athleteName: athlete.name || '',
      athleteAge: athlete.age || null,
      athleteGender: athlete.gender || 'male',
      injuryDateJalali: dateJalali,
      bodyRegion: inferredRegion,
      notes: lines.join('\n'),
    });
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fadeIn min-w-0">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-200/80 text-violet-700 flex items-center justify-center shrink-0">
            <PersonStanding className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-[#0F172A] truncate">
              ارزیابی ناهنجاری‌های قامتی (Postural Assessment)
            </h2>
            <p className="text-xs text-[#64748B]">
              غربالگری سریع در ۳ نمای استاندارد جانبی، قدامی و خلفی
            </p>
          </div>
        </div>

        <div className="w-full sm:w-44 shrink-0">
          <label className="block text-[11px] font-bold text-[#64748B] mb-1">
            تاریخ ارزیابی (شمسی)
          </label>
          <DatePicker
            value={dateJalali}
            onChange={val => {
              if (!val || Array.isArray(val)) return;
              updatePosture({ dateJalali: val.format('YYYY/MM/DD') });
            }}
            calendar={persian}
            locale={persian_fa}
            format="YYYY/MM/DD"
            calendarPosition="bottom-right"
            editable={false}
            containerClassName="w-full"
            inputClass="w-full min-h-9 px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs font-bold text-[#0F172A] text-center cursor-pointer"
          />
        </div>
      </div>

      {/* AI Posture Scanner (Client-side MediaPipe Pose) */}
      <PostureAIScanner
        athleteName={athlete.name}
        onApplyToForm={patch => updatePosture(patch)}
        onCapturedImageChange={setCapturedScanImage}
      />

      {/* Severe Finding Alert Banner */}
      {summary.severeCount > 0 && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FFFBEB] border border-amber-300 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950 shadow-2xs"
        >
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
          <p className="leading-6 font-bold">
            ناهنجاری شدید ثبت شده است ({toPersianDigits(summary.severeCount)} مورد)؛ در صورت وجود درد یا محدودیت حرکتی، پرونده را به بخش بازتوانی ارجاع دهید.
          </p>
        </div>
      )}

      {/* 3 Standard Views */}
      <div className="space-y-4">
        {POSTURE_SECTIONS.map(section => (
          <div
            key={section.id}
            className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-3.5"
          >
            <div className="border-b border-[#F1F5F9] pb-2.5">
              <h3 className="text-sm font-black text-[#0F172A]">{section.title}</h3>
              <p className="text-[11px] text-[#64748B] mt-0.5">{section.subtitle}</p>
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {section.items.map(item => {
                const currentVal = posture[item.key];
                return (
                  <div
                    key={item.key}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                      <span className="text-xs font-bold text-[#0F172A]">{item.label}</span>
                      {item.manualOnly && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-[#E2E8F0] text-[10px] font-bold text-[#64748B] shrink-0">
                          بررسی دستی
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 sm:w-[300px] shrink-0">
                      {SEVERITY_OPTIONS.map(opt => {
                        const isSelected = currentVal === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updatePosture({ [item.key]: opt.value })}
                            className={`min-h-9 px-2 py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors cursor-pointer ${
                              isSelected
                                ? opt.activeClass
                                : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Coach Notes + Smart Rehab Referral Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs space-y-4">
        <div>
          <label htmlFor="posture-notes" className="block text-xs font-bold text-[#334155] mb-1.5">
            یادداشت کوتاه مربی (اختیاری)
          </label>
          <textarea
            id="posture-notes"
            rows={2}
            value={posture.notes || ''}
            onChange={e => updatePosture({ notes: e.target.value })}
            placeholder="مشاهدات تکمیلی، شکایت درد یا توصیه تمرینات اصلاحی..."
            className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#1E40AF] focus:outline-none text-xs"
          />
        </div>

        {/* Referral Toggle */}
        <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#ECFDF5]/60 border border-emerald-200 cursor-pointer">
          <div className="flex items-center gap-2.5 min-w-0">
            <HeartPulse className="w-4 h-4 text-[#059669] shrink-0" />
            <span className="text-xs font-extrabold text-[#0F172A]">
              نیازمند ارجاع به بخش بازتوانی و آسیب‌های ورزشی
            </span>
          </div>
          <input
            type="checkbox"
            checked={Boolean(posture.needsRehabReferral)}
            onChange={e => updatePosture({ needsRehabReferral: e.target.checked })}
            className="w-4 h-4 accent-[#059669] shrink-0 cursor-pointer"
          />
        </label>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[#F1F5F9]">
          <div className="text-xs text-[#059669] font-bold flex items-center gap-1.5 min-h-5">
            {savedFeedback && (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>ارزیابی قامتی با موفقیت ذخیره شد.</span>
              </>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPrintPreviewOpen(true)}
              className="min-h-10 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0F172A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#1E40AF] shrink-0" />
              <span>چاپ / PDF ارزیابی</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveOnly}
              className="min-h-10 px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره ارزیابی قامتی'}</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAndRefer}
              className="min-h-10 px-4 py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <HeartPulse className="w-4 h-4 shrink-0" />
              <span>ثبت و ارجاع به بخش بازتوانی</span>
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* Printable / PDF Postural Report Modal (includes ephemeral AI scan image if captured) */}
      {isPrintPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setIsPrintPreviewOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-4xl bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden my-auto"
          >
            {/* Modal Controls (hidden in print) */}
            <div className="px-4 sm:px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2 print:hidden">
              <span className="text-xs sm:text-sm font-black text-[#0F172A]">
                پیش‌نمایش گزارش چاپ / PDF ناهنجاری‌های قامتی
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-9 px-3.5 py-1.5 rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>چاپ / ذخیره PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintPreviewOpen(false)}
                  className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-200/70 cursor-pointer"
                  aria-label="بستن"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Report Body */}
            <div className="p-4 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto print:max-h-none print:overflow-visible">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <h3 className="text-base font-black text-[#0F172A]">
                    گزارش ارزیابی ناهنجاری‌های قامتی — باکس جوان
                  </h3>
                  <div className="text-xs text-[#64748B] mt-1">
                    ورزشکار: <strong className="text-[#0F172A]">{athlete.name || 'بدون نام'}</strong> ·{' '}
                    {toPersianDigits(athlete.age)} سال · {athlete.gender === 'female' ? 'زن' : 'مرد'}
                  </div>
                </div>
                <div className="text-xs font-bold text-[#475569]">
                  تاریخ ارزیابی: {toPersianDigits(dateJalali)}
                </div>
              </div>

              <div className={`grid grid-cols-1 ${capturedScanImage ? 'md:grid-cols-12' : ''} gap-5 items-start`}>
                {capturedScanImage && (
                  <div className="md:col-span-5 space-y-1.5">
                    <div className="text-xs font-extrabold text-[#0F172A]">تصویر تحلیل‌شده (AI)</div>
                    <img
                      src={capturedScanImage}
                      alt="تصویر تحلیل‌شده ناهنجاری قامتی"
                      className="w-full h-auto rounded-xl border border-[#E2E8F0] shadow-xs"
                    />
                  </div>
                )}

                <div className={capturedScanImage ? 'md:col-span-7 space-y-3' : 'space-y-3'}>
                  {POSTURE_SECTIONS.map(section => (
                    <div key={section.id} className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                      <div className="px-3 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-black text-[#0F172A]">
                        {section.title}
                      </div>
                      <div className="divide-y divide-[#F1F5F9] text-xs">
                        {section.items.map(item => {
                          const val = posture[item.key];
                          const labelFa =
                            SEVERITY_OPTIONS.find(o => o.value === val)?.label || 'ثبت‌نشده';
                          return (
                            <div
                              key={item.key}
                              className="px-3 py-2 flex items-center justify-between gap-2"
                            >
                              <span className="text-[#334155] font-medium">{item.label}</span>
                              <span className="font-extrabold text-[#0F172A] shrink-0">
                                {labelFa}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {posture.notes?.trim() && (
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs text-[#475569] leading-6">
                      <strong className="text-[#0F172A]">یادداشت مربی: </strong>
                      {posture.notes}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
