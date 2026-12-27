import React, { useMemo, useState } from 'react';
import DatePicker, { DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import gregorian_en from 'react-date-object/locales/gregorian_en';
import { AthleteData, Gender } from '../types/fitness';
import {
  CalendarDays,
  ClipboardCheck,
  Info,
  Plus,
  Search,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { formatPersianDate, todayLocalIso, toPersianDigits } from '../lib/formatFa';

export interface NewAthleteInput {
  name: string;
  age: number;
  gender: Gender;
  date: string;
}

interface AthletesListPageProps {
  athletes: AthleteData[];
  selectedId: string;
  selectionNotice?: string | null;
  onDismissNotice?: () => void;
  onStartAssessment: (id: string) => void;
  onCreateAthlete: (input: NewAthleteInput) => void;
  onDeleteAthlete: (id: string) => Promise<void> | void;
}

function parseIsoToJalali(iso?: string): DateObject {
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    return new DateObject({ calendar: gregorian, locale: gregorian_en, year: y, month: m, day: d }).convert(
      persian,
      persian_fa
    );
  }
  return new DateObject({ calendar: persian, locale: persian_fa });
}

function normalizeFa(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک');
}

function getLastAssessmentDate(athlete: AthleteData): string | undefined {
  const candidates: string[] = [];
  if (athlete.date) candidates.push(athlete.date);
  if (athlete.history && athlete.history.length > 0) {
    for (const item of athlete.history) {
      if (item.date) candidates.push(item.date);
    }
  }
  if (candidates.length === 0) return undefined;
  return candidates.sort((a, b) => b.localeCompare(a))[0];
}

export const AthletesListPage: React.FC<AthletesListPageProps> = ({
  athletes,
  selectedId,
  selectionNotice,
  onDismissNotice,
  onStartAssessment,
  onCreateAthlete,
  onDeleteAthlete,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteAthlete, setConfirmDeleteAthlete] = useState<AthleteData | null>(null);
  const [deleting, setDeleting] = useState(false);

  // New Athlete Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState<string>('25');
  const [newGender, setNewGender] = useState<Gender>('male');
  const [newDate, setNewDate] = useState<string>(todayLocalIso());
  const [formError, setFormError] = useState<string | null>(null);

  const openAddModal = () => {
    setNewName('');
    setNewAge('25');
    setNewGender('male');
    setNewDate(todayLocalIso());
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setFormError('لطفاً نام و نام خانوادگی ورزشکار را وارد کنید.');
      return;
    }
    const parsedAge = Number(newAge);
    if (!Number.isFinite(parsedAge) || parsedAge < 6 || parsedAge > 99) {
      setFormError('لطفاً سن معتبر بین ۶ تا ۹۹ سال وارد کنید.');
      return;
    }
    setIsAddModalOpen(false);
    onCreateAthlete({
      name: trimmedName,
      age: Math.round(parsedAge),
      gender: newGender,
      date: newDate || todayLocalIso(),
    });
  };

  const filteredAthletes = useMemo(() => {
    const q = normalizeFa(searchQuery);
    if (!q) return athletes;
    return athletes.filter(a => normalizeFa(a.name || '').includes(q));
  }, [athletes, searchQuery]);

  const canDelete = athletes.length > 1;

  const handleConfirmDelete = async () => {
    if (!confirmDeleteAthlete || deleting) return;
    setDeleting(true);
    try {
      await onDeleteAthlete(confirmDeleteAthlete.id);
      setConfirmDeleteAthlete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-4 sm:space-y-5 animate-fadeIn min-w-0">
      {/* Optional notice when redirected from Assessment tab without selecting an athlete */}
      {selectionNotice && (
        <div
          role="status"
          className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#1E40AF]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Info className="w-4 h-4 shrink-0" />
            <span className="font-bold leading-5">{selectionNotice}</span>
          </div>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              className="p-1 rounded-lg hover:bg-blue-100 text-[#1E40AF] shrink-0 cursor-pointer"
              aria-label="بستن پیام"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Simple Page Header */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-[#1E40AF] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-[#0F172A]">لیست ورزشکاران</h2>
              <span className="px-2 py-0.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-bold text-[#475569]">
                {toPersianDigits(athletes.length)} پرونده
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              ورزشکار مورد نظر را انتخاب کنید یا پرونده جدید بسازید.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="w-full sm:w-auto min-h-10 px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-2xs"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>افزودن ورزشکار جدید</span>
        </button>
      </div>

      {/* Search Bar + List Container */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        {/* Search Input */}
        <div className="p-3.5 sm:p-4 border-b border-[#F1F5F9]">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="جستجو بر اساس نام ورزشکار..."
              aria-label="جستجو بر اساس نام ورزشکار"
              className="w-full min-h-10 pr-10 pl-9 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:border-[#1E40AF] focus:bg-white focus:outline-none text-xs sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#94A3B8] hover:text-[#0F172A] hover:bg-slate-100 cursor-pointer"
                aria-label="پاک کردن جستجو"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Empty Search State */}
        {filteredAthletes.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <User className="w-9 h-9 text-[#CBD5E1] mx-auto" />
            <div className="text-sm font-bold text-[#0F172A]">ورزشکاری با این نام پیدا نشد</div>
            <p className="text-xs text-[#64748B]">
              عبارت جستجو را تغییر دهید یا یک ورزشکار جدید اضافه کنید.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Clean Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold text-[#64748B]">
                    <th className="py-3 px-4">نام ورزشکار</th>
                    <th className="py-3 px-4 whitespace-nowrap">سن</th>
                    <th className="py-3 px-4 whitespace-nowrap">جنسیت</th>
                    <th className="py-3 px-4 whitespace-nowrap">آخرین ارزیابی</th>
                    <th className="py-3 px-4 text-left whitespace-nowrap">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-xs">
                  {filteredAthletes.map(athlete => {
                    const isSelected = athlete.id === selectedId;
                    const lastDate = getLastAssessmentDate(athlete);
                    return (
                      <tr
                        key={athlete.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-blue-50/40' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {athlete.profileImage ? (
                              <img
                                src={athlete.profileImage}
                                alt={athlete.name}
                                className="w-8 h-8 rounded-lg object-cover shrink-0 border border-[#E2E8F0]"
                              />
                            ) : (
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                                  isSelected
                                    ? 'bg-[#1E40AF] text-white'
                                    : 'bg-slate-100 text-[#475569] border border-[#E2E8F0]'
                                }`}
                              >
                                {(athlete.name || 'و').slice(0, 1)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-[#0F172A] truncate">
                                  {athlete.name || 'بدون نام'}
                                </span>
                                {isSelected && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-blue-100 text-[#1E40AF] text-[10px] font-bold shrink-0">
                                    فعال
                                  </span>
                                )}
                              </div>
                              {athlete.sportRole && (
                                <div className="text-[11px] text-[#64748B] truncate">
                                  {athlete.sportRole}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-[#334155]">
                          {toPersianDigits(athlete.age)} سال
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                              athlete.gender === 'female'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                                : 'bg-blue-50 text-[#1E40AF] border border-blue-200/70'
                            }`}
                          >
                            {athlete.gender === 'female' ? 'زن' : 'مرد'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-[#475569]">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                            <span>{lastDate ? formatPersianDate(lastDate) : 'ثبت نشده'}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onStartAssessment(athlete.id)}
                              className="min-h-9 px-3 py-1.5 rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>شروع / مشاهده ارزیابی</span>
                            </button>
                            <button
                              type="button"
                              disabled={!canDelete}
                              onClick={() => setConfirmDeleteAthlete(athlete)}
                              title={
                                canDelete
                                  ? 'حذف پرونده ورزشکار'
                                  : 'حداقل یک پرونده ورزشکار باید در سامانه باقی بماند'
                              }
                              className="min-h-9 px-2.5 py-1.5 rounded-xl border border-rose-200 text-[#DC2626] hover:bg-[#FEF2F2] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>حذف پرونده</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards (360px - 767px) — zero horizontal page scroll */}
            <div className="md:hidden divide-y divide-[#F1F5F9]">
              {filteredAthletes.map(athlete => {
                const isSelected = athlete.id === selectedId;
                const lastDate = getLastAssessmentDate(athlete);
                return (
                  <div
                    key={athlete.id}
                    className={`p-3.5 space-y-3 ${isSelected ? 'bg-blue-50/35' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2.5 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {athlete.profileImage ? (
                          <img
                            src={athlete.profileImage}
                            alt={athlete.name}
                            className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[#E2E8F0]"
                          />
                        ) : (
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                              isSelected
                                ? 'bg-[#1E40AF] text-white'
                                : 'bg-slate-100 text-[#475569] border border-[#E2E8F0]'
                            }`}
                          >
                            {(athlete.name || 'و').slice(0, 1)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-extrabold text-[#0F172A] truncate">
                              {athlete.name || 'بدون نام'}
                            </span>
                            {isSelected && (
                              <span className="px-1.5 py-0.5 rounded-md bg-blue-100 text-[#1E40AF] text-[10px] font-bold">
                                فعال
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[#64748B] mt-0.5">
                            <span>{toPersianDigits(athlete.age)} سال</span>
                            <span className="text-[#CBD5E1]">·</span>
                            <span>{athlete.gender === 'female' ? 'زن' : 'مرد'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
                      <span className="text-[#64748B]">آخرین ارزیابی:</span>
                      <strong className="text-[#0F172A] font-bold">
                        {lastDate ? formatPersianDate(lastDate) : 'ثبت نشده'}
                      </strong>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartAssessment(athlete.id)}
                        className="flex-1 min-h-10 px-3 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>شروع / مشاهده ارزیابی</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canDelete}
                        onClick={() => setConfirmDeleteAthlete(athlete)}
                        title={
                          canDelete
                            ? 'حذف پرونده ورزشکار'
                            : 'حداقل یک پرونده ورزشکار باید در سامانه باقی بماند'
                        }
                        className="min-h-10 px-3 py-2 rounded-xl border border-rose-200 text-[#DC2626] hover:bg-[#FEF2F2] text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* New Athlete Quick Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-athlete-modal-title"
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F1F5F9]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-[#1E40AF] flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 id="add-athlete-modal-title" className="text-sm font-black text-[#0F172A]">
                    افزودن ورزشکار جدید
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    اطلاعات پایه را وارد کنید تا میز کار ارزیابی باز شود
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-slate-100 cursor-pointer"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {formError && (
                <div className="rounded-xl bg-[#FEF2F2] border border-rose-200 px-3 py-2 text-xs font-bold text-[#DC2626]">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="new-athlete-name" className="block text-xs font-bold text-[#334155] mb-1.5">
                  نام و نام خانوادگی
                </label>
                <input
                  id="new-athlete-name"
                  type="text"
                  autoFocus
                  value={newName}
                  onChange={e => {
                    setNewName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="مثلاً: علی رضایی"
                  className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#1E40AF] focus:outline-none text-sm font-semibold text-[#0F172A] transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-athlete-age" className="block text-xs font-bold text-[#334155] mb-1.5">
                    سن (سال)
                  </label>
                  <input
                    id="new-athlete-age"
                    type="number"
                    min={6}
                    max={99}
                    value={newAge}
                    onChange={e => {
                      setNewAge(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="w-full min-h-10 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#1E40AF] focus:outline-none text-sm font-bold text-[#0F172A] text-center transition-colors"
                  />
                </div>

                <div>
                  <span className="block text-xs font-bold text-[#334155] mb-1.5">جنسیت</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      ['male', 'مرد'],
                      ['female', 'زن'],
                    ] as const).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setNewGender(val)}
                        className={`min-h-10 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                          newGender === val
                            ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                            : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1.5">
                  تاریخ ثبت (شمسی)
                </label>
                <DatePicker
                  value={parseIsoToJalali(newDate)}
                  onChange={val => {
                    if (!val || Array.isArray(val)) return;
                    const iso = val.convert(gregorian, gregorian_en).format('YYYY-MM-DD');
                    setNewDate(iso);
                  }}
                  calendar={persian}
                  locale={persian_fa}
                  format="YYYY/MM/DD"
                  calendarPosition="bottom-right"
                  editable={false}
                  placeholder="انتخاب تاریخ شمسی"
                  containerClassName="w-full"
                  inputClass="w-full min-h-10 px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm font-bold text-[#0F172A] text-center focus:bg-white focus:outline-none focus:border-[#1E40AF] transition-colors cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="min-h-10 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#475569] text-xs font-bold transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-10 px-5 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#D97706] text-[#0F172A] text-xs font-extrabold transition-colors cursor-pointer"
                >
                  ثبت و ورود به میز کار
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteAthlete && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => !deleting && setConfirmDeleteAthlete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-athlete-title"
            onClick={e => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xl space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] border border-rose-200 text-[#DC2626] flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 id="delete-athlete-title" className="text-sm font-black text-[#0F172A]">
                  تایید حذف پرونده ورزشکار
                </h3>
                <p className="text-xs text-[#475569] leading-6">
                  آیا از حذف کامل پرونده{' '}
                  <strong className="text-[#0F172A]">
                    «{confirmDeleteAthlete.name || 'بدون نام'}»
                  </strong>{' '}
                  و تمام ارزیابی‌های ثبت‌شده او اطمینان دارید؟ این عملیات قابل بازگشت نیست.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteAthlete(null)}
                className="min-h-9 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#475569] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-9 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-rose-700 text-white text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'در حال حذف...' : 'بله، حذف پرونده'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
