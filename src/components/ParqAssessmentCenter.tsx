import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Eraser,
  Eye,
  FileText,
  HeartPulse,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AthleteData } from '../types/fitness';
import {
  HealthAssessmentPayload,
  HealthAssessmentRecord,
  HealthAssessmentStats,
  HealthAssessmentStatus,
  MedicationItem,
  RiskLevel,
} from '../types/parq';
import {
  createHealthAssessment,
  deleteHealthAssessment,
  fetchHealthAssessments,
  reviewHealthAssessment,
} from '../lib/api';

interface ParqAssessmentCenterProps {
  athletes: AthleteData[];
  selectedAthleteId?: string;
  coachName: string;
  isHeadCoach: boolean;
  onExportPdf?: () => void;
}

const PARQ_QUESTIONS = [
  {
    id: 'q1_heart_condition',
    num: 1,
    text: 'آیا تاکنون پزشک به شما گفته است که مشکل قلبی دارید و باید فقط فعالیت بدنی توصیه‌شده توسط پزشک را انجام دهید؟',
  },
  {
    id: 'q2_chest_pain_activity',
    num: 2,
    text: 'آیا هنگام انجام فعالیت بدنی، در قفسه سینه خود احساس درد می‌کنید؟',
  },
  {
    id: 'q3_chest_pain_rest',
    num: 3,
    text: 'آیا طی یک ماه گذشته، زمانی که فعالیت بدنی انجام نمی‌دادید، درد قفسه سینه داشته‌اید؟',
  },
  {
    id: 'q4_dizziness_balance',
    num: 4,
    text: 'آیا به دلیل سرگیجه تعادل خود را از دست می‌دهید یا تاکنون دچار بیهوشی یا از دست دادن هوشیاری شده‌اید؟',
  },
  {
    id: 'q5_bone_joint_problem',
    num: 5,
    text: 'آیا مشکل یا آسیب استخوانی، مفصلی یا عضلانی دارید که ممکن است با افزایش یا تغییر فعالیت بدنی تشدید شود؟',
  },
  {
    id: 'q6_blood_pressure_meds',
    num: 6,
    text: 'آیا در حال حاضر پزشک برای فشار خون یا بیماری قلبی شما دارویی تجویز کرده است؟',
  },
  {
    id: 'q7_other_reasons',
    num: 7,
    text: 'آیا دلیل دیگری می‌شناسید که باعث شود انجام فعالیت بدنی برای شما نامناسب یا خطرناک باشد؟',
  },
] as const;

const BODY_AREAS = ['مچ پا', 'زانو', 'لگن', 'کمر', 'شانه', 'گردن', 'آرنج', 'مچ دست'];
const CHRONIC_CONDITIONS = [
  'بیماری قلبی',
  'بیماری عروق کرونر',
  'فشار خون بالا',
  'کلسترول بالا',
  'دیابت',
  'بیماری تنفسی',
  'بیماری کلیوی',
  'بیماری متابولیک',
];
const HOBBY_OPTIONS = [
  'مطالعه',
  'بازی‌های ویدیویی',
  'باغبانی',
  'کار با خودرو و فنی',
  'استفاده از گوشی و اینترنت',
  'پیاده‌روی و طبیعت',
];

const RISK_META: Record<RiskLevel, { label: string; badge: string }> = {
  GREEN: { label: 'کم‌خطر', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  YELLOW: { label: 'احتیاط', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  RED: { label: 'پرخطر', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const STATUS_META: Record<HealthAssessmentStatus, { label: string; badge: string }> = {
  PENDING: { label: 'در انتظار بررسی', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  APPROVED: { label: 'تایید تمرین', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CONDITIONAL: { label: 'تایید مشروط / اصلاحی', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  REFERRAL_NEEDED: { label: 'نیازمند ارجاع پزشک', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

function computeLiveBmi(weight: number, height: number) {
  if (!weight || !height || height <= 0) return { bmi: null as number | null, category: 'نیازمند قد و وزن' };
  const hM = height / 100;
  const bmi = Number((weight / (hM * hM)).toFixed(1));
  let category = 'وزن طبیعی';
  if (bmi < 18.5) category = 'کمبود وزن';
  else if (bmi >= 25 && bmi < 30) category = 'اضافه وزن';
  else if (bmi >= 30) category = 'چاقی';
  return { bmi, category };
}

export const ParqAssessmentCenter: React.FC<ParqAssessmentCenterProps> = ({
  athletes,
  selectedAthleteId,
  coachName,
  isHeadCoach,
  onExportPdf,
}) => {
  const [view, setView] = useState<'list' | 'new'>('list');
  const [items, setItems] = useState<HealthAssessmentRecord[]>([]);
  const [stats, setStats] = useState<HealthAssessmentStats>({
    total: 0,
    highRisk: 0,
    moderateRisk: 0,
    lowRisk: 0,
    pendingReviews: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | HealthAssessmentStatus>('ALL');

  // Detail & Review modal state
  const [selectedRecord, setSelectedRecord] = useState<HealthAssessmentRecord | null>(null);
  const [reviewStatus, setReviewStatus] = useState<HealthAssessmentStatus>('APPROVED');
  const [reviewDecision, setReviewDecision] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  // Wizard state
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<HealthAssessmentRecord | null>(null);

  const defaultAthlete = useMemo(
    () => athletes.find(a => a.id === selectedAthleteId) || athletes[0],
    [athletes, selectedAthleteId]
  );

  const [linkedAthleteId, setLinkedAthleteId] = useState<string>(defaultAthlete?.id || '');
  const [fullName, setFullName] = useState(defaultAthlete?.name || '');
  const [gender, setGender] = useState(defaultAthlete?.gender === 'female' ? 'خانم' : 'آقا');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [age, setAge] = useState<number>(defaultAthlete?.age || 25);
  const [height, setHeight] = useState<number>(defaultAthlete?.height || 175);
  const [weight, setWeight] = useState<number>(defaultAthlete?.weight || 75);
  const [doctorName, setDoctorName] = useState('');
  const [doctorPhone, setDoctorPhone] = useState('');
  const [physiotherapistName, setPhysiotherapistName] = useState('');

  const [parqAnswers, setParqAnswers] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PARQ_QUESTIONS.map(q => [q.id, false]))
  );
  const [parqNotes, setParqNotes] = useState('');

  const [occupation, setOccupation] = useState('');
  const [specialShoes, setSpecialShoes] = useState('خیر');
  const [prolongedSitting, setProlongedSitting] = useState(false);
  const [repetitiveMovement, setRepetitiveMovement] = useState(false);
  const [repetitiveMovementDesc, setRepetitiveMovementDesc] = useState('');
  const [stressLevel, setStressLevel] = useState(4);
  const [recreation, setRecreation] = useState('');
  const [hobbies, setHobbies] = useState<string[]>([]);

  const [affectedAreas, setAffectedAreas] = useState<string[]>([]);
  const [injuryType, setInjuryType] = useState('');
  const [occurrenceTime, setOccurrenceTime] = useState('');
  const [hasSymptoms, setHasSymptoms] = useState(false);
  const [hadSurgery, setHadSurgery] = useState(false);
  const [surgeryType, setSurgeryType] = useState('');
  const [surgeryDate, setSurgeryDate] = useState('');
  const [chronicConditions, setChronicConditions] = useState<string[]>([]);
  const [medications, setMedications] = useState<MedicationItem[]>([]);

  // Signature canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHealthAssessments({
        riskLevel: riskFilter,
        status: statusFilter,
        search,
      });
      setItems(res.items);
      setStats(res.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت پرونده‌های غربالگری ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, [riskFilter, statusFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadList();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [loadList]);

  const handleSelectAthleteProfile = (id: string) => {
    setLinkedAthleteId(id);
    const ath = athletes.find(a => a.id === id);
    if (ath) {
      setFullName(ath.name);
      setGender(ath.gender === 'female' ? 'خانم' : 'آقا');
      setAge(ath.age || 25);
      setHeight(ath.height || 175);
      setWeight(ath.weight || 75);
    }
  };

  const toggleItem = (list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    setter(list.includes(value) ? list.filter(v => v !== value) : [...list, value]);
  };

  // Signature pad helpers
  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) * canvas.width) / rect.width,
      y: ((clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const startDraw = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getCanvasPoint(clientX, clientY);
    drawingRef.current = true;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const moveDraw = (clientX: number, clientY: number) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(clientX, clientY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const stopDraw = () => {
    drawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const readSignatureDataUrl = (): string | null => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return null;
    const pixels = new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
    return pixels.some(c => c !== 0) ? canvas.toDataURL('image/png') : null;
  };

  const resetWizard = () => {
    setStep(1);
    setSubmittedResult(null);
    setParqAnswers(Object.fromEntries(PARQ_QUESTIONS.map(q => [q.id, false])));
    setParqNotes('');
    setAffectedAreas([]);
    setChronicConditions([]);
    setMedications([]);
    setHadSurgery(false);
    setSurgeryType('');
    setSurgeryDate('');
    clearSignature();
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || age < 5 || height < 80 || weight < 20) {
      window.alert('لطفاً نام، سن، قد و وزن معتبر وارد کنید.');
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const payload: HealthAssessmentPayload = {
        athleteId: linkedAthleteId || null,
        personal: {
          fullName: fullName.trim(),
          gender,
          phone: phone.trim(),
          birthDate: birthDate.trim(),
          age: Number(age),
          height: Number(height),
          weight: Number(weight),
          doctorName: doctorName.trim(),
          doctorPhone: doctorPhone.trim(),
          physiotherapistName: physiotherapistName.trim(),
        },
        parq: { ...parqAnswers, generalNotes: parqNotes.trim() },
        lifestyle: {
          occupation: occupation.trim(),
          specialShoes,
          prolongedSitting,
          repetitiveMovement,
          repetitiveMovementDesc: repetitiveMovementDesc.trim(),
          stressLevel,
          recreation: recreation.trim(),
          hobbies,
        },
        injuries: {
          affectedAreas,
          injuryType: injuryType.trim(),
          occurrenceTime: occurrenceTime.trim(),
          hasSymptoms,
        },
        surgeries: {
          hadSurgery,
          surgeryType: surgeryType.trim(),
          surgeryDate: surgeryDate.trim(),
        },
        medicalConditions: { chronicConditions },
        medications: medications.filter(m => m.name.trim()),
        signature: readSignatureDataUrl(),
      };

      const created = await createHealthAssessment(payload);
      setSubmittedResult(created);
      loadList();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'ثبت پرونده غربالگری ناموفق بود.');
    } finally {
      setSubmitting(false);
    }
  };

  const openRecordModal = (rec: HealthAssessmentRecord) => {
    setSelectedRecord(rec);
    setReviewStatus(rec.status);
    setReviewDecision(rec.review?.trainerDecision || '');
    setReviewNotes(rec.review?.trainerNotes || '');
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setSavingReview(true);
    try {
      await reviewHealthAssessment(selectedRecord.id, {
        status: reviewStatus,
        trainerDecision: reviewDecision,
        trainerNotes: reviewNotes,
        trainerName: coachName,
      });
      setSelectedRecord(null);
      loadList();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'ذخیره نظر مربی ناموفق بود.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!window.confirm('آیا از حذف این پرونده غربالگری سلامت مطمئن هستید؟')) return;
    try {
      await deleteHealthAssessment(id);
      if (selectedRecord?.id === id) setSelectedRecord(null);
      loadList();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'حذف پرونده ناموفق بود.');
    }
  };

  const liveBmi = computeLiveBmi(weight, height);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-orange-50 border border-orange-200 text-[#FF6B00] flex items-center justify-center shrink-0">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">مرکز غربالگری سلامت و ریسک‌سنجی ورزشی (PAR-Q)</h2>
            <p className="text-xs text-slate-500 mt-1">
              ثبت سوابق پزشکی، پرسشنامه ۷ سوالی PAR-Q، ارزیابی خودکار سطح ریسک و تاییدیه مربی پیش از شروع تمرین
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onExportPdf && (
            <button
              type="button"
              onClick={onExportPdf}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white text-[#1E40AF] border border-[#E2E8F0] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>خروجی PDF این بخش</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setView('list')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              view === 'list'
                ? 'bg-[#172033] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            کارتابل پرونده‌ها ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => {
              resetWizard();
              setView('new');
            }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              view === 'new'
                ? 'bg-[#FF6B00] text-white'
                : 'bg-orange-50 text-[#FF6B00] border border-orange-200 hover:bg-orange-100'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>ارزیابی سلامت جدید</span>
          </button>
        </div>
      </div>

      {view === 'list' ? (
        <>
          {/* KPI Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">کل پرونده‌های سلامت</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{stats.total}</div>
            </div>
            <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-xs">
              <div className="text-xs text-rose-600 font-bold flex items-center gap-1">
                <ShieldAlert className="w-4 h-4" />
                <span>پرخطر (قرمز)</span>
              </div>
              <div className="text-2xl font-black text-rose-600 mt-1">{stats.highRisk}</div>
            </div>
            <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs">
              <div className="text-xs text-amber-600 font-bold flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" />
                <span>نیازمند احتیاط (زرد)</span>
              </div>
              <div className="text-2xl font-black text-amber-600 mt-1">{stats.moderateRisk}</div>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs">
              <div className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" />
                <span>در انتظار بررسی</span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">{stats.pendingReviews}</div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="جستجو بر اساس نام، شماره تماس یا کد رهگیری (PQ-...)..."
                className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
            <select
              value={riskFilter}
              onChange={e => setRiskFilter(e.target.value as 'ALL' | RiskLevel)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 font-medium"
            >
              <option value="ALL">همه سطوح ریسک</option>
              <option value="RED">پرخطر (قرمز)</option>
              <option value="YELLOW">احتیاط (زرد)</option>
              <option value="GREEN">کم‌خطر (سبز)</option>
            </select>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'ALL' | HealthAssessmentStatus)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 font-medium"
            >
              <option value="ALL">همه وضعیت‌ها</option>
              <option value="PENDING">در انتظار بررسی</option>
              <option value="REFERRAL_NEEDED">نیازمند ارجاع پزشک</option>
              <option value="CONDITIONAL">تایید مشروط</option>
              <option value="APPROVED">تایید تمرین</option>
            </select>
          </div>

          {/* List */}
          {error ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700">{error}</div>
          ) : loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              در حال بارگذاری پرونده‌های غربالگری...
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
              <ClipboardCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">هنوز پرونده غربالگری ثبت نشده است</div>
              <p className="text-xs text-slate-500">برای شروع ارزیابی سلامت مراجع جدید روی دکمه «ارزیابی سلامت جدید» کلیک کنید.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="w-full overflow-x-auto -mx-1 px-1">
                <table className="w-full min-w-[640px] text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4 font-bold">کد رهگیری</th>
                      <th className="py-3 px-4 font-bold">نام مراجع</th>
                      <th className="py-3 px-4 font-bold">سن / BMI</th>
                      <th className="py-3 px-4 font-bold">سطح ریسک</th>
                      <th className="py-3 px-4 font-bold">وضعیت</th>
                      <th className="py-3 px-4 font-bold text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map(item => {
                      const riskMeta = RISK_META[item.riskLevel] || RISK_META.GREEN;
                      const statusMeta = STATUS_META[item.status] || STATUS_META.PENDING;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono text-[11px] font-bold text-slate-600">
                            {item.trackingCode || '-'}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{item.personal?.fullName}</div>
                            <div className="text-[11px] text-slate-500">{item.personal?.phone || 'بدون شماره'}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div>{item.personal?.age} سال</div>
                            <div className="text-[11px] text-slate-500">
                              BMI: {item.bmi ?? '-'} {item.bmiResult?.category ? `(${item.bmiResult.category})` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex px-2.5 py-1 rounded-lg border text-[11px] font-bold ${riskMeta.badge}`}>
                              {riskMeta.label}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex px-2.5 py-1 rounded-lg border text-[11px] font-bold ${statusMeta.badge}`}>
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openRecordModal(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-orange-50 hover:text-[#FF6B00] text-slate-700 font-bold transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>بررسی و نظر مربی</span>
                              </button>
                              {isHeadCoach && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRecord(item.id)}
                                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                                  title="حذف پرونده"
                                >
                                  <Trash2 className="w-4 h-4" />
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
            </div>
          )}
        </>
      ) : submittedResult ? (
        /* Result Summary Card */
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-5 shadow-xs">
          <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-orange-50 border border-orange-200 text-[#FF6B00]">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <div className="text-xs font-mono font-bold text-slate-500">کد رهگیری: {submittedResult.trackingCode}</div>
            <h3 className="text-lg font-black text-slate-900 mt-1">
              {submittedResult.riskResult?.riskTitle || RISK_META[submittedResult.riskLevel].label}
            </h3>
            <p className="text-xs text-slate-600 leading-6 mt-2">{submittedResult.riskResult?.recommendation}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <span className="text-slate-500">شاخص BMI: </span>
              <strong className="text-slate-900">
                {submittedResult.bmi ?? '-'} ({submittedResult.bmiResult?.category})
              </strong>
            </div>
            <div>
              <span className="text-slate-500">پاسخ مثبت PAR-Q: </span>
              <strong className="text-slate-900">{submittedResult.riskResult?.positiveParqCount ?? 0} مورد</strong>
            </div>
          </div>
          {((submittedResult.riskResult?.flags?.length || 0) > 0 || (submittedResult.riskResult?.warnings?.length || 0) > 0) && (
            <div className="text-right space-y-1.5">
              <div className="text-xs font-bold text-slate-700">فاکتورهای تشخیصی شناسایی‌شده:</div>
              {[...(submittedResult.riskResult?.flags || []), ...(submittedResult.riskResult?.warnings || [])].map((f, idx) => (
                <div
                  key={idx}
                  className={`px-3 py-2 rounded-xl text-xs border ${
                    f.level === 'HIGH'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  <strong>{f.source}: </strong>
                  {f.message}
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setView('list')}
              className="px-5 py-2.5 rounded-xl bg-[#172033] text-white text-xs font-bold"
            >
              بازگشت به کارتابل
            </button>
            <button
              type="button"
              onClick={resetWizard}
              className="px-5 py-2.5 rounded-xl bg-orange-50 text-[#FF6B00] border border-orange-200 text-xs font-bold"
            >
              ثبت پرونده جدید
            </button>
          </div>
        </div>
      ) : (
        /* 5-Step PAR-Q Wizard */
        <form onSubmit={handleSubmitForm} className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 space-y-6 shadow-xs">
          {/* Stepper */}
          <div className="flex overflow-x-auto whitespace-nowrap gap-2 pb-1 sm:grid sm:grid-cols-5">
            {[
              [1, 'مشخصات فردی'],
              [2, 'پرسشنامه PAR-Q'],
              [3, 'سبک زندگی'],
              [4, 'سوابق و داروها'],
              [5, 'تعهد و امضا'],
            ].map(([n, label]) => (
              <button
                key={n}
                type="button"
                onClick={() => setStep(n as number)}
                className={`min-h-10 px-3 py-2 rounded-xl border text-center text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                  step === n
                    ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                    : step > (n as number)
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                {n}. {label}
              </button>
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-4">
              {athletes.length > 0 && (
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-xs font-bold text-slate-700 shrink-0">اتصال به پروفایل ورزشکار:</label>
                  <select
                    value={linkedAthleteId}
                    onChange={e => handleSelectAthleteProfile(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">-- بدون اتصال (مراجع آزاد) --</option>
                    {athletes.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.age} سال)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">نام و نام خانوادگی *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">جنسیت</label>
                  <select
                    value={gender}
                    onChange={e => setGender(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="آقا">آقا</option>
                    <option value="خانم">خانم</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">شماره تماس</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="0912..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">سن (سال) *</label>
                  <input
                    type="number"
                    required
                    min={5}
                    max={120}
                    value={age}
                    onChange={e => setAge(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">قد (سانتی‌متر) *</label>
                  <input
                    type="number"
                    required
                    min={80}
                    max={250}
                    value={height}
                    onChange={e => setHeight(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">وزن (کیلوگرم) *</label>
                  <input
                    type="number"
                    required
                    min={20}
                    max={350}
                    step="0.1"
                    value={weight}
                    onChange={e => setWeight(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">تاریخ تولد</label>
                  <input
                    type="text"
                    value={birthDate}
                    onChange={e => setBirthDate(e.target.value)}
                    placeholder="مثلاً 1375/04/12"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">نام پزشک معالج (اختیاری)</label>
                  <input
                    type="text"
                    value={doctorName}
                    onChange={e => setDoctorName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">شماره پزشک / فیزیوتراپیست</label>
                  <input
                    type="text"
                    value={doctorPhone}
                    onChange={e => setDoctorPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between text-xs">
                <span>محاسبه زنده شاخص توده بدنی (BMI):</span>
                <div className="flex items-center gap-2">
                  <strong className="text-base text-[#FF6B00]">{liveBmi.bmi ?? '-'}</strong>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10">{liveBmi.category}</span>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              {PARQ_QUESTIONS.map(q => (
                <div
                  key={q.id}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="text-xs text-slate-800 font-medium leading-6">
                    <span className="inline-block w-5 text-center font-black text-[#FF6B00] ml-1">{q.num}.</span>
                    {q.text}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setParqAnswers(prev => ({ ...prev, [q.id]: false }))}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold border ${
                        !parqAnswers[q.id]
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      خیر
                    </button>
                    <button
                      type="button"
                      onClick={() => setParqAnswers(prev => ({ ...prev, [q.id]: true }))}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold border ${
                        parqAnswers[q.id]
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      بله
                    </button>
                  </div>
                </div>
              ))}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">توضیحات تکمیلی PAR-Q</label>
                <textarea
                  rows={2}
                  value={parqNotes}
                  onChange={e => setParqNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">شغل</label>
                  <input
                    type="text"
                    value={occupation}
                    onChange={e => setOccupation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">استفاده از کفش طبی / کفی خاص</label>
                  <input
                    type="text"
                    value={specialShoes}
                    onChange={e => setSpecialShoes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={prolongedSitting}
                    onChange={e => setProlongedSitting(e.target.checked)}
                  />
                  <span>نشستن طولانی‌مدت در روز</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={repetitiveMovement}
                    onChange={e => setRepetitiveMovement(e.target.checked)}
                  />
                  <span>حرکات تکراری شغلی</span>
                </label>
              </div>

              {repetitiveMovement && (
                <input
                  type="text"
                  value={repetitiveMovementDesc}
                  onChange={e => setRepetitiveMovementDesc(e.target.value)}
                  placeholder="توضیح حرکات تکراری (مثلاً کار مداوم با موس/تایپ)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">سطح استرس روزانه: {stressLevel} از ۱۰</label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={stressLevel}
                  onChange={e => setStressLevel(Number(e.target.value))}
                  className="w-full accent-[#FF6B00]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">سرگرمی‌ها و عادات</label>
                <div className="flex flex-wrap gap-2">
                  {HOBBY_OPTIONS.map(h => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => toggleItem(hobbies, setHobbies, h)}
                      className={`px-3 py-1.5 rounded-xl border font-medium ${
                        hobbies.includes(h)
                          ? 'bg-[#172033] text-white border-[#172033]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">فعالیت‌های ورزشی / تفریحی فعلی</label>
                <input
                  type="text"
                  value={recreation}
                  onChange={e => setRecreation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-2">نواحی دارای سابقه آسیب اسکلتی-عضلانی</label>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {BODY_AREAS.map(area => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleItem(affectedAreas, setAffectedAreas, area)}
                      className={`p-2 rounded-xl border font-bold ${
                        affectedAreas.includes(area)
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {area}
                    </button>
                  ))}
                </div>
              </div>

              {affectedAreas.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-rose-50/60 p-3.5 rounded-2xl border border-rose-200">
                  <input
                    type="text"
                    placeholder="نوع آسیب"
                    value={injuryType}
                    onChange={e => setInjuryType(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="زمان وقوع"
                    value={occurrenceTime}
                    onChange={e => setOccurrenceTime(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                  <label className="flex items-center gap-2 font-bold text-rose-800">
                    <input type="checkbox" checked={hasSymptoms} onChange={e => setHasSymptoms(e.target.checked)} />
                    <span>هم‌اکنون علائم درد فعال است</span>
                  </label>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-2">بیماری‌های مزمن</label>
                <div className="flex flex-wrap gap-2">
                  {CHRONIC_CONDITIONS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleItem(chronicConditions, setChronicConditions, c)}
                      className={`px-3 py-1.5 rounded-xl border font-medium ${
                        chronicConditions.includes(c)
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={hadSurgery} onChange={e => setHadSurgery(e.target.checked)} />
                  <span>سابقه عمل جراحی دارم</span>
                </label>
                {hadSurgery && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="نوع جراحی"
                      value={surgeryType}
                      onChange={e => setSurgeryType(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200"
                    />
                    <input
                      type="text"
                      placeholder="تاریخ جراحی"
                      value={surgeryDate}
                      onChange={e => setSurgeryDate(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">داروهای مصرفی</span>
                  <button
                    type="button"
                    onClick={() => setMedications(prev => [...prev, { name: '', dosage: '', reason: '' }])}
                    className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold"
                  >
                    + افزودن دارو
                  </button>
                </div>
                {medications.map((med, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      placeholder="نام دارو"
                      value={med.name}
                      onChange={e =>
                        setMedications(prev => prev.map((m, i) => (i === idx ? { ...m, name: e.target.value } : m)))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-200"
                    />
                    <input
                      type="text"
                      placeholder="دوز مصرفی"
                      value={med.dosage}
                      onChange={e =>
                        setMedications(prev => prev.map((m, i) => (i === idx ? { ...m, dosage: e.target.value } : m)))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-200"
                    />
                    <input
                      type="text"
                      placeholder="دلیل مصرف"
                      value={med.reason}
                      onChange={e =>
                        setMedications(prev => prev.map((m, i) => (i === idx ? { ...m, reason: e.target.value } : m)))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setMedications(prev => prev.filter((_, i) => i !== idx))}
                      className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 font-bold"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 leading-6 text-slate-700">
                اینجانب تأیید می‌کنم که تمامی اطلاعات پزشکی و پاسخ‌های پرسشنامه PAR-Q را با صداقت کامل وارد کرده‌ام و متعهد می‌شوم در صورت بروز هرگونه تغییر در وضعیت سلامت، پیش از جلسه تمرین به مربی اطلاع دهم.
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-700">امضای دیجیتال مراجع (اختیاری)</label>
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 font-bold"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>پاک کردن امضا</span>
                  </button>
                </div>
                <canvas
                  ref={canvasRef}
                  width={640}
                  height={160}
                  onMouseDown={e => startDraw(e.clientX, e.clientY)}
                  onMouseMove={e => moveDraw(e.clientX, e.clientY)}
                  onMouseUp={stopDraw}
                  onMouseLeave={stopDraw}
                  onTouchStart={e => {
                    const t = e.touches[0];
                    if (t) startDraw(t.clientX, t.clientY);
                  }}
                  onTouchMove={e => {
                    const t = e.touches[0];
                    if (t) moveDraw(t.clientX, t.clientY);
                  }}
                  onTouchEnd={stopDraw}
                  className="w-full h-36 rounded-2xl border-2 border-dashed border-slate-300 bg-white touch-none cursor-crosshair"
                />
              </div>
            </div>
          )}

          {/* Wizard Navigation */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep(s => Math.max(1, s - 1))}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 disabled:opacity-40"
            >
              مرحله قبل
            </button>
            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep(s => Math.min(5, s + 1))}
                className="px-5 py-2 rounded-xl bg-[#172033] text-white text-xs font-bold"
              >
                مرحله بعد
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'در حال ثبت و تحلیل...' : 'ثبت نهایی و محاسبه ریسک'}
              </button>
            )}
          </div>
        </form>
      )}

      {/* Detail & Trainer Review Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 w-[calc(100%-1.5rem)] sm:w-full max-w-2xl max-h-[90dvh] overflow-y-auto p-4 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">پرونده سلامت: {selectedRecord.personal?.fullName}</h3>
                <div className="text-xs text-slate-500 font-mono">{selectedRecord.trackingCode}</div>
              </div>
              <button type="button" onClick={() => setSelectedRecord(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <div>سن: <strong>{selectedRecord.personal?.age}</strong></div>
              <div>قد/وزن: <strong>{selectedRecord.personal?.height} / {selectedRecord.personal?.weight}</strong></div>
              <div>BMI: <strong>{selectedRecord.bmi ?? '-'}</strong></div>
              <div>ریسک: <strong>{RISK_META[selectedRecord.riskLevel]?.label}</strong></div>
            </div>

            {selectedRecord.riskResult && (
              <div className="space-y-2 text-xs">
                <div className="font-bold text-slate-800">{selectedRecord.riskResult.riskTitle}</div>
                <p className="text-slate-600 leading-6">{selectedRecord.riskResult.recommendation}</p>
                {[...(selectedRecord.riskResult.flags || []), ...(selectedRecord.riskResult.warnings || [])].map((f, i) => (
                  <div
                    key={i}
                    className={`px-3 py-2 rounded-xl border ${
                      f.level === 'HIGH' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    <strong>{f.source}: </strong>
                    {f.message}
                  </div>
                ))}
              </div>
            )}

            {selectedRecord.signature && (
              <div className="text-xs">
                <div className="font-bold text-slate-700 mb-1">امضای مراجع:</div>
                <img src={selectedRecord.signature} alt="امضای مراجع" className="h-20 border border-slate-200 rounded-xl bg-slate-50 p-1" />
              </div>
            )}

            <form onSubmit={handleSaveReview} className="space-y-3 border-t border-slate-200 pt-4 text-xs">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#FF6B00]" />
                <span>ثبت نظر و تصمیم مربی</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">وضعیت تایید</label>
                  <select
                    value={reviewStatus}
                    onChange={e => setReviewStatus(e.target.value as HealthAssessmentStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="PENDING">در انتظار بررسی</option>
                    <option value="APPROVED">تایید تمرین</option>
                    <option value="CONDITIONAL">تایید مشروط / اصلاحی</option>
                    <option value="REFERRAL_NEEDED">نیازمند ارجاع پزشک</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">تصمیم تمرینی</label>
                  <input
                    type="text"
                    value={reviewDecision}
                    onChange={e => setReviewDecision(e.target.value)}
                    placeholder="مثلاً مجاز به تمرینات پایه و اصلاحی"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">ملاحظات مربی</label>
                <textarea
                  rows={3}
                  value={reviewNotes}
                  onChange={e => setReviewNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  بستن
                </button>
                <button
                  type="submit"
                  disabled={savingReview}
                  className="px-5 py-2 rounded-xl bg-[#FF6B00] text-white font-bold disabled:opacity-50"
                >
                  {savingReview ? 'در حال ذخیره...' : 'ذخیره نظر مربی'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
