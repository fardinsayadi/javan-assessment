import React, { useState } from 'react';
import { AthleteData, Gender } from '../types/fitness';
import { calculateAllFitnessMetrics } from '../utils/fitnessCalculations';
import { buildThreeLayerReport } from '../utils/normativeStandards';
import { Plus, Download, Search, Trash2, Edit2, Check, FileSpreadsheet, Sparkles, Filter } from 'lucide-react';

interface InteractiveSpreadsheetProps {
  athletes: AthleteData[];
  onUpdateAthlete: (index: number, updated: AthleteData) => void;
  onAddAthlete: () => void;
  onDeleteAthlete: (id: string) => void;
  onDownloadExcel: () => void;
  onDownloadCsv: () => void;
  onSelectAthleteForDetail: (id: string) => void;
}

export const InteractiveSpreadsheet: React.FC<InteractiveSpreadsheetProps> = ({
  athletes,
  onUpdateAthlete,
  onAddAthlete,
  onDeleteAthlete,
  onDownloadExcel,
  onDownloadCsv,
  onSelectAthleteForDetail,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<AthleteData | null>(null);

  const filteredAthletes = athletes.filter(a =>
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.gender === 'male' ? 'مرد' : 'زن').includes(searchTerm)
  );

  const startEdit = (athlete: AthleteData) => {
    setEditingId(athlete.id);
    setEditFormData({ ...athlete });
  };

  const saveEdit = (index: number) => {
    if (editFormData) {
      onUpdateAthlete(index, editFormData);
    }
    setEditingId(null);
    setEditFormData(null);
  };

  return (
    <div className="space-y-4">
      {/* Spreadsheet Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-bold">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              جدول شیت اکسل هوشمند (Live Fitness Spreadsheet)
            </h2>
            <p className="text-xs text-slate-500">
              ورود چند نفره، فرمول‌های زنده، ویرایش مستقیم و استخراج فایل اکسل
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          {/* Search Box */}
          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              placeholder="جستجوی نام یا جنسیت..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-9 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00]/20 focus:border-[#FF6B00]"
            />
          </div>

          <button
            onClick={onAddAthlete}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن سطر</span>
          </button>

          <button
            onClick={onDownloadCsv}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی CSV</span>
          </button>

          <button
            onClick={onDownloadExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#FF6B00] hover:bg-[#E05E00] rounded-xl transition-colors shadow-sm shadow-orange-500/20"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود اکسل (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Mobile athlete cards */}
      <div className="md:hidden space-y-3">
        {filteredAthletes.map(athlete => {
          const metrics = calculateAllFitnessMetrics(athlete);
          const clinical = buildThreeLayerReport(athlete, metrics);
          const fms = clinical.screening.fms;
          const statusPill =
            clinical.screening.status === 'red'
              ? 'bg-[#FEF2F2] text-[#DC2626] border-rose-200'
              : clinical.screening.status === 'yellow'
                ? 'bg-[#FFFBEB] text-[#D97706] border-amber-200'
                : 'bg-[#ECFDF5] text-[#059669] border-emerald-200';
          return (
            <article key={athlete.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <button onClick={() => onSelectAthleteForDetail(athlete.id)} className="w-full text-right" aria-label={`نمایش پرونده ${athlete.name}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-black text-slate-900 truncate">{athlete.name || 'بی‌نام'}</h3>
                    <p className="text-xs text-slate-500 mt-1">{athlete.gender === 'male' ? 'آقا' : 'خانم'}، {athlete.age} سال · آخرین تست {athlete.date}</p>
                  </div>
                  <span className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-bold shrink-0 ${statusPill}`}>
                    {clinical.screening.labelFa}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                  <div className="rounded-xl bg-slate-50 p-2 text-center"><span className="block text-[10px] text-slate-500">قد</span><strong className="text-xs">{athlete.height} cm</strong></div>
                  <div className="rounded-xl bg-slate-50 p-2 text-center"><span className="block text-[10px] text-slate-500">وزن</span><strong className="text-xs">{athlete.weight} kg</strong></div>
                  <div className="rounded-xl bg-orange-50 p-2 text-center"><span className="block text-[10px] text-orange-700">BMI</span><strong className="text-xs text-orange-900">{metrics.bmi}</strong></div>
                  <div className="rounded-xl bg-slate-900 p-2 text-center"><span className="block text-[10px] text-slate-300">FMS</span><strong className="text-xs text-white" dir="ltr">{fms.total === null ? '—' : `${fms.total}/21`}</strong></div>
                </div>
              </button>
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
                <button onClick={() => onSelectAthleteForDetail(athlete.id)} className="flex-1 min-h-11 rounded-xl bg-[#FF6B00] text-white text-xs font-black">مشاهده و ویرایش پرونده</button>
                {athletes.length > 1 && (
                  <button onClick={() => onDeleteAthlete(athlete.id)} className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center" aria-label={`حذف ${athlete.name}`}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {filteredAthletes.length === 0 && (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">ورزشکاری با این مشخصات پیدا نشد.</div>
        )}
      </div>

      {/* Interactive Table Container */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="w-full overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full min-w-[1400px] text-xs text-right border-collapse">
            <thead className="bg-slate-100/80 sticky top-0 z-20 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3 border-l border-slate-200 w-12 text-center">ردیف</th>
                <th className="py-3 px-3 border-l border-slate-200 min-w-[140px]">نام آزمودنی</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[70px]">جنسیت</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[60px]">سن</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[70px]">قد (cm)</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[70px]">وزن (kg)</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[70px]">کمر (cm)</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[70px]">باسن (cm)</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[90px] bg-blue-50/70 text-blue-900">فرمول BMI</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[90px] bg-blue-50/70 text-blue-900">فرمول WHR</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[70px]">شنا</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[70px]">درازنشست</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[75px]">سنسور IMU</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[95px]">وزنه × تکرار</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[95px] bg-violet-50/70 text-violet-900">تخمین 1RM</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[95px]">استقامت متابولیک (Cindy)</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[95px] bg-rose-50/70 text-rose-900">سطح Cindy</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[85px] bg-amber-50/70 text-amber-900">Y-B راست %</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[85px] bg-amber-50/70 text-amber-900">Y-B چپ %</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[85px]">عدم‌تقارن</th>
                <th className="py-3 px-2 border-l border-slate-200 min-w-[85px] bg-orange-50/70 text-orange-900">FMS</th>
                <th className="py-3 px-3 border-l border-slate-200 min-w-[130px] bg-slate-200/70 text-slate-900 font-black">وضعیت غربالگری</th>
                <th className="py-3 px-3 min-w-[100px] text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {filteredAthletes.map((ath, index) => {
                const isEditing = editingId === ath.id;
                const metrics = calculateAllFitnessMetrics(ath);
                const clinical = buildThreeLayerReport(ath, metrics);
                const fms = clinical.screening.fms;
                const currentData = isEditing && editFormData ? editFormData : ath;

                return (
                  <tr
                    key={ath.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                    }`}
                  >
                    <td className="py-2.5 px-3 border-l border-slate-100 text-center font-bold text-slate-400">
                      {index + 1}
                    </td>

                    {/* Name */}
                    <td className="py-2.5 px-3 border-l border-slate-100 font-sans font-semibold text-slate-800">
                      {isEditing ? (
                        <input
                          type="text"
                          value={currentData.name}
                          onChange={(e) => setEditFormData({ ...currentData, name: e.target.value })}
                          className="w-full px-2 py-1 bg-white border border-blue-400 rounded text-xs"
                        />
                      ) : (
                        <button
                          onClick={() => onSelectAthleteForDetail(ath.id)}
                          className="hover:text-blue-600 hover:underline text-right"
                        >
                          {ath.name || 'بی‌نام'}
                        </button>
                      )}
                    </td>

                    {/* Gender */}
                    <td className="py-2.5 px-2 border-l border-slate-100 font-sans text-slate-600">
                      {isEditing ? (
                        <select
                          value={currentData.gender}
                          onChange={(e) => setEditFormData({ ...currentData, gender: e.target.value as Gender })}
                          className="w-full p-1 bg-white border border-blue-400 rounded text-xs"
                        >
                          <option value="male">مرد</option>
                          <option value="female">زن</option>
                        </select>
                      ) : (
                        ath.gender === 'male' ? 'مرد' : 'زن'
                      )}
                    </td>

                    {/* Age */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <input
                          type="number"
                          value={currentData.age}
                          onChange={(e) => setEditFormData({ ...currentData, age: Number(e.target.value) })}
                          className="w-12 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                        />
                      ) : (
                        ath.age
                      )}
                    </td>

                    {/* Height */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <input
                          type="number"
                          value={currentData.height}
                          onChange={(e) => setEditFormData({ ...currentData, height: Number(e.target.value) })}
                          className="w-14 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                        />
                      ) : (
                        ath.height
                      )}
                    </td>

                    {/* Weight */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <input
                          type="number"
                          value={currentData.weight}
                          onChange={(e) => setEditFormData({ ...currentData, weight: Number(e.target.value) })}
                          className="w-14 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                        />
                      ) : (
                        ath.weight
                      )}
                    </td>

                    {/* Waist */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <input
                          type="number"
                          value={currentData.waist}
                          onChange={(e) => setEditFormData({ ...currentData, waist: Number(e.target.value) })}
                          className="w-14 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                        />
                      ) : (
                        ath.waist
                      )}
                    </td>

                    {/* Hip */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <input
                          type="number"
                          value={currentData.hip}
                          onChange={(e) => setEditFormData({ ...currentData, hip: Number(e.target.value) })}
                          className="w-14 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                        />
                      ) : (
                        ath.hip
                      )}
                    </td>

                    {/* Formula BMI */}
                    <td className="py-2.5 px-2 border-l border-slate-100 bg-blue-50/40 font-bold text-blue-950">
                      {metrics.bmi}
                    </td>

                    {/* Formula WHR */}
                    <td className="py-2.5 px-2 border-l border-slate-100 bg-blue-50/40 font-bold text-blue-950">
                      {metrics.whr}
                    </td>

                    {/* Push-ups */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <input
                          type="number"
                          value={currentData.pushUps}
                          onChange={(e) => setEditFormData({ ...currentData, pushUps: Number(e.target.value) })}
                          className="w-12 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                        />
                      ) : (
                        ath.pushUps
                      )}
                    </td>

                    {/* Curl-ups */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <input
                          type="number"
                          value={currentData.curlsUp}
                          onChange={(e) => setEditFormData({ ...currentData, curlsUp: Number(e.target.value) })}
                          className="w-12 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                        />
                      ) : (
                        ath.curlsUp
                      )}
                    </td>

                    {/* Gait Pro IMU */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {metrics.imuHasData ? `${metrics.imuScore}/100` : '-'}
                    </td>

                    {/* Weight x Reps */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={currentData.threeRmWeight}
                            onChange={(e) => setEditFormData({ ...currentData, threeRmWeight: Number(e.target.value) })}
                            className="w-12 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                            title="وزنه (kg)"
                          />
                          <span className="text-[10px]">×</span>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={currentData.threeRmReps ?? 3}
                            onChange={(e) => setEditFormData({ ...currentData, threeRmReps: Math.max(1, Math.min(30, Number(e.target.value) || 1)) })}
                            className="w-10 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                            title="تکرار"
                          />
                        </div>
                      ) : (
                        `${ath.threeRmWeight}kg × ${ath.threeRmReps ?? 3}`
                      )}
                    </td>

                    {/* Formula 1RM */}
                    <td className="py-2.5 px-2 border-l border-slate-100 bg-violet-50/40 font-bold text-violet-950">
                      {metrics.estimatedOneRmAverage} kg
                    </td>

                    {/* Cindy Benchmark */}
                    <td className="py-2.5 px-2 border-l border-slate-100 text-slate-700">
                      {isEditing ? (
                        <input
                          type="number"
                          value={currentData.cindyRounds ?? 0}
                          onChange={(e) => setEditFormData({ ...currentData, cindyRounds: Number(e.target.value) })}
                          className="w-14 p-1 bg-white border border-blue-400 rounded text-xs text-center"
                        />
                      ) : (
                        metrics.cindyRoundsDisplay
                      )}
                    </td>

                    {/* Cindy Performance Level */}
                    <td className="py-2.5 px-2 border-l border-slate-100 bg-rose-50/40 font-sans font-bold text-rose-950 text-[11px]">
                      {clinical.performanceProfile.find(p => p.key === 'metabolic')?.tierLabelFa || '—'}
                    </td>

                    {/* Y-B Right % */}
                    <td className="py-2.5 px-2 border-l border-slate-100 bg-amber-50/40 font-bold text-amber-950">
                      {metrics.yBalanceRightComposite}%
                    </td>

                    {/* Y-B Left % */}
                    <td className="py-2.5 px-2 border-l border-slate-100 bg-amber-50/40 font-bold text-amber-950">
                      {metrics.yBalanceLeftComposite}%
                    </td>

                    {/* Asymmetry */}
                    <td className="py-2.5 px-2 border-l border-slate-100">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${metrics.hasAnteriorAsymmetryRisk ? 'bg-rose-100 text-rose-700' : 'text-slate-600'}`}>
                        {metrics.anteriorAsymmetry} cm
                      </span>
                    </td>

                    {/* FMS Total */}
                    <td className="py-2.5 px-2 border-l border-slate-100 bg-orange-50/40 font-bold text-orange-950" dir="ltr">
                      {fms.total === null ? '—' : `${fms.total} / 21`}
                    </td>

                    {/* Screening Traffic Light Status */}
                    <td className="py-2.5 px-3 border-l border-slate-100 bg-slate-50/50 font-sans">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                          clinical.screening.status === 'red'
                            ? 'bg-[#FEF2F2] text-[#DC2626] border-rose-200'
                            : clinical.screening.status === 'yellow'
                              ? 'bg-[#FFFBEB] text-[#D97706] border-amber-200'
                              : 'bg-[#ECFDF5] text-[#059669] border-emerald-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            clinical.screening.status === 'red'
                              ? 'bg-[#DC2626]'
                              : clinical.screening.status === 'yellow'
                                ? 'bg-[#D97706]'
                                : 'bg-[#059669]'
                          }`}
                        />
                        <span>{clinical.screening.labelFa}</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {isEditing ? (
                          <button
                            onClick={() => saveEdit(athletes.findIndex(item => item.id === ath.id))}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                            title="ذخیره"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => startEdit(ath)}
                            className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded"
                            title="ویرایش مستقیم"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {athletes.length > 1 && (
                          <button
                            onClick={() => onDeleteAthlete(ath.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                            title="حذف سطر"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Table Footer Summary */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-4 flex-wrap">
            <span>تعداد سوابق: <strong className="text-slate-900 font-mono">{athletes.length}</strong> آزمودنی</span>
            <span>بدون هشدار (سبز): <strong className="text-[#059669] font-mono">
              {athletes.filter(a => buildThreeLayerReport(a, calculateAllFitnessMetrics(a)).screening.status === 'green').length}
            </strong></span>
            <span>هشدار ریسک (قرمز): <strong className="text-[#DC2626] font-mono">
              {athletes.filter(a => buildThreeLayerReport(a, calculateAllFitnessMetrics(a)).screening.status === 'red').length}
            </strong></span>
          </div>
          <span className="text-[11px] text-slate-500">
            برای باز کردن پنل اختصاصی و تحلیل جامع هر آزمودنی، روی نام فرد کلیک کنید.
          </span>
        </div>
      </div>
    </div>
  );
};
