import { z } from 'zod';

const nonNegNum = z.number().finite().min(0);
const optionalNonNegNum = nonNegNum.optional();

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'نام کاربری الزامی است.').transform(v => v.toLowerCase()),
  password: z.string().min(1, 'رمز عبور الزامی است.'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'رمز عبور فعلی الزامی است.'),
  newPassword: z.string().min(12, 'رمز جدید باید حداقل ۱۲ نویسه باشد.'),
});

export const createCoachSchema = z.object({
  username: z
    .string()
    .trim()
    .transform(v => v.toLowerCase())
    .refine(v => /^[a-z0-9._-]{3,80}$/.test(v), 'نام کاربری معتبر نیست.'),
  displayName: z.string().trim().min(1, 'نام نمایشی الزامی است.').max(200),
  password: z.string().min(12, 'رمز حساب باید حداقل ۱۲ کاراکتر باشد.'),
  role: z.enum(['coach', 'head_coach']).optional().default('coach'),
});

export const updateCoachSchema = z.object({
  displayName: z.string().trim().min(1, 'نام نمایشی معتبر الزامی است.').max(200),
  role: z.enum(['coach', 'head_coach']).optional().default('coach'),
  isActive: z.boolean().optional().default(true),
});

export const athleteSchema = z
  .object({
    id: z.string().trim().min(1).max(120),
    name: z.string().trim().min(1).max(200),
    gender: z.enum(['male', 'female']),
    date: z.string().max(50),
    age: nonNegNum,
    height: nonNegNum,
    weight: nonNegNum,
    waist: nonNegNum,
    hip: nonNegNum,
    pushUps: nonNegNum,
    curlsUp: nonNegNum,
    threeRmWeight: nonNegNum,
    threeRmReps: z.number().finite().min(1).max(30).optional(),
    limbLengthRight: nonNegNum,
    limbLengthLeft: nonNegNum,
    anteriorRight: nonNegNum,
    anteriorLeft: nonNegNum,
    posteromedialRight: nonNegNum,
    posteromedialLeft: nonNegNum,
    posterolateralRight: nonNegNum,
    posterolateralLeft: nonNegNum,
    plankSeconds: optionalNonNegNum,
    ymcaRecoveryHeartRate: optionalNonNegNum,
    cindyRounds: optionalNonNegNum,
    cindyExtraReps: optionalNonNegNum,
    history: z.array(z.unknown()).max(500).optional(),
    notes: z.string().max(15_000).optional(),
    sportRole: z.string().max(120).optional(),
    profileImage: z.string().max(3_000_000).optional(),
    threeRmExercise: z.string().max(200).optional(),
    fms: z.record(z.string(), z.unknown()).optional(),
    imu: z.record(z.string(), z.unknown()).optional(),
    recovery: z.record(z.string(), z.unknown()).optional(),
    ignoredTests: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const syncAthletesSchema = z.object({
  athletes: z.array(athleteSchema).max(1000),
});

export const createHealthAssessmentSchema = z.object({
  athleteId: z.string().trim().max(120).nullable().optional(),
  category: z.enum(['health_screening', 'biomechanics', 'fitness_performance', 'periodic_monitoring']).optional(),
  personal: z.object({
    fullName: z.string().trim().min(1, 'نام و نام خانوادگی مراجع الزامی است.').max(200),
    gender: z.string().optional().default(''),
    phone: z.string().trim().optional().default(''),
    birthDate: z.string().trim().optional().default(''),
    age: z.coerce.number().finite().min(5, 'سن معتبر نیست.').max(120, 'سن معتبر نیست.'),
    height: z.coerce.number().finite().min(80, 'قد معتبر نیست.').max(250, 'قد معتبر نیست.'),
    weight: z.coerce.number().finite().min(20, 'وزن معتبر نیست.').max(350, 'وزن معتبر نیست.'),
    doctorName: z.string().trim().optional().default(''),
    doctorPhone: z.string().trim().optional().default(''),
    physiotherapistName: z.string().trim().optional().default(''),
  }),
  parq: z.record(z.string(), z.unknown()).optional().default({}),
  lifestyle: z.record(z.string(), z.unknown()).optional().default({}),
  injuries: z.record(z.string(), z.unknown()).optional().default({}),
  surgeries: z.record(z.string(), z.unknown()).optional().default({}),
  medicalConditions: z
    .object({
      chronicConditions: z.array(z.string()).optional().default([]),
    })
    .optional()
    .default({ chronicConditions: [] }),
  medications: z
    .array(
      z.object({
        name: z.string().trim().optional().default(''),
        dosage: z.string().trim().optional().default(''),
        reason: z.string().trim().optional().default(''),
      })
    )
    .max(50)
    .optional()
    .default([]),
  signature: z.string().max(500_000).nullable().optional(),
});

export const reviewHealthAssessmentSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REFERRAL_NEEDED', 'CONDITIONAL']).optional().default('APPROVED'),
  trainerNotes: z.string().trim().max(5000).optional().default(''),
  trainerDecision: z.string().trim().max(500).optional().default(''),
  trainerName: z.string().trim().max(200).optional(),
});

export const createYBalanceSchema = z.object({
  athleteId: z.string().trim().min(1, 'شناسه ورزشکار الزامی است.').max(120),
  date: z.string().max(50).optional(),
  limbLengthRightCm: z.coerce.number().finite().gt(0).max(250),
  limbLengthLeftCm: z.coerce.number().finite().gt(0).max(250),
  anteriorRightCm: z.coerce.number().finite().min(0).max(250),
  anteriorLeftCm: z.coerce.number().finite().min(0).max(250),
  posteromedialRightCm: z.coerce.number().finite().min(0).max(250),
  posteromedialLeftCm: z.coerce.number().finite().min(0).max(250),
  posterolateralRightCm: z.coerce.number().finite().min(0).max(250),
  posterolateralLeftCm: z.coerce.number().finite().min(0).max(250),
  notes: z.string().trim().max(2000).optional().default(''),
});
