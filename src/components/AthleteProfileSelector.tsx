import React from 'react';
import { AthleteData } from '../types/fitness';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import { formatPersianDate, toPersianDigits } from '../lib/formatFa';

interface AthleteProfileSelectorProps {
  athletes: AthleteData[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
}

export const AthleteProfileSelector: React.FC<AthleteProfileSelectorProps> = ({
  athletes,
  selectedId,
  onSelect,
  onAdd,
  onDelete,
}) => {
  const current = athletes.find(a => a.id === selectedId) || athletes[0];

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] px-3.5 py-2.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 min-w-0">
      {/* Compact Horizontal Athlete Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap min-w-0 flex-1 pb-0.5 lg:pb-0">
        {athletes.map(athlete => {
          const isSelected = athlete.id === selectedId;
          return (
            <button
              key={athlete.id}
              type="button"
              onClick={() => onSelect(athlete.id)}
              className={`inline-flex items-center gap-2 min-h-9 px-2.5 py-1.5 rounded-xl text-xs transition-all shrink-0 border cursor-pointer ${
                isSelected
                  ? 'bg-blue-50 text-[#1E40AF] border-blue-300 font-extrabold shadow-2xs'
                  : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-white hover:text-[#0F172A] font-semibold'
              }`}
            >
              {athlete.profileImage ? (
                <img
                  src={athlete.profileImage}
                  alt={athlete.name}
                  className="w-6 h-6 rounded-lg object-cover shrink-0"
                />
              ) : (
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-[11px] shrink-0 ${
                    isSelected ? 'bg-[#1E40AF] text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {(athlete.name || 'و').slice(0, 1)}
                </span>
              )}
              <span className="truncate max-w-[120px]">{athlete.name || 'بدون نام'}</span>
              {isSelected && (
                <span className="hidden sm:inline text-[10px] font-medium text-[#475569]">
                  ({toPersianDigits(athlete.age)} سال)
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Inline Actions: Add New + Last Assessment Jalali Date + Subtle Delete */}
      <div className="flex items-center justify-between lg:justify-end gap-2 shrink-0 border-t lg:border-t-0 border-[#F1F5F9] pt-2 lg:pt-0">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#475569] whitespace-nowrap">
          <CalendarDays className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
          <span className="hidden sm:inline">آخرین ارزیابی:</span>
          <strong className="text-[#0F172A] font-bold">{formatPersianDate(current?.date)}</strong>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onAdd}
            className="min-h-9 px-3 py-1.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>ورزشکار جدید</span>
          </button>

          {athletes.length > 1 && (
            <button
              type="button"
              onClick={() => onDelete(selectedId)}
              className="min-h-9 w-9 rounded-xl border border-transparent hover:border-rose-200 text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors inline-flex items-center justify-center cursor-pointer shrink-0"
              title="حذف پرونده ورزشکار فعال"
              aria-label="حذف پرونده"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
