export type Gender = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type FmsScore = 0 | 1 | 2 | 3;
export type PostureSeverity = 'normal' | 'mild' | 'moderate' | 'severe';
export type AssessmentCategory = 'health_screening' | 'biomechanics' | 'fitness_performance' | 'periodic_monitoring';

export interface PosturalAssessment {
  dateJalali?: string;
  // Sagittal view
  forwardHead?: PostureSeverity;
  roundedShoulders?: PostureSeverity;
  kyphosis?: PostureSeverity;
  lordosis?: PostureSeverity;
  pelvicTilt?: PostureSeverity;
  // Anterior view
  shoulderHeightAsymmetry?: PostureSeverity;
  kneeAlignment?: PostureSeverity;
  footRotation?: PostureSeverity;
  // Posterior view
  spineAsymmetryScoliosis?: PostureSeverity;
  scapularWinging?: PostureSeverity;
  flatFootPronation?: PostureSeverity;
  // Notes & referral
  notes?: string;
  needsRehabReferral?: boolean;
}

export interface YBalanceAssessmentData {
  id?: string;
  athleteId?: string;
  date?: string;
  limbLengthRightCm: number;
  limbLengthLeftCm: number;
  anteriorRightCm: number;
  anteriorLeftCm: number;
  posteromedialRightCm: number;
  posteromedialLeftCm: number;
  posterolateralRightCm: number;
  posterolateralLeftCm: number;
  notes?: string;
}

export interface YBalanceMetrics {
  compositeRightPct: number;
  compositeLeftPct: number;
  averageCompositePct: number;
  anteriorAsymmetryCm: number;
  posteromedialAsymmetryCm: number;
  posterolateralAsymmetryCm: number;
  compositeAsymmetryPct: number;
  status: 'optimal' | 'warning' | 'risk';
  statusLabelFa: string;
  flags: string[];
}

export interface FmsAssessment {
  deepSquat?: FmsScore;
  hurdleStepRight?: FmsScore;
  hurdleStepLeft?: FmsScore;
  inlineLungeRight?: FmsScore;
  inlineLungeLeft?: FmsScore;
  shoulderMobilityRight?: FmsScore;
  shoulderMobilityLeft?: FmsScore;
  activeStraightLegRaiseRight?: FmsScore;
  activeStraightLegRaiseLeft?: FmsScore;
  trunkStabilityPushUp?: FmsScore;
  rotaryStabilityRight?: FmsScore;
  rotaryStabilityLeft?: FmsScore;
  shoulderClearingRightPain?: boolean;
  shoulderClearingLeftPain?: boolean;
  extensionClearingPain?: boolean;
  flexionClearingPain?: boolean;
  notes?: string;
}

/** Gait Pro IMU Sensor Measurements (optional) */
export interface ImuAssessment {
  jumpHeightCm?: number; // Vertical jump height (cm)
  gctMs?: number; // Ground Contact Time (ms)
  rsi?: number; // Reactive Strength Index
  gaitSymmetryLeft?: number; // Left limb % (Right = 100 - Left)
  peakVelocityMs?: number; // Peak movement velocity (m/s)
  notes?: string;
}

/** Recovery, Workload & Return-to-Play Tracking (optional) */
export interface RecoveryMetrics {
  hrvMs?: number;
  hrvBaselineMs?: number;
  restingHeartRate?: number;
  sleepScore?: number; // 0-100
  fatigueIndex?: number; // 0-100
  acwr?: number; // Acute:Chronic Workload Ratio
  rehabStage?: string;
  clearancePct?: number; // 0-100
}

/** Per-test exclusion flags: ignored tests carry 0 weight in overall readiness */
export interface IgnoredTests {
  bodyComposition?: boolean;
  pushUps?: boolean;
  curlsUp?: boolean;
  strength?: boolean;
  cindy?: boolean;
  yBalance?: boolean;
  imu?: boolean;
}

export interface AthleteData {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  date: string;
  sportRole?: string;
  profileImage?: string; // Base64 encoded image string
  notes?: string;
  fms?: FmsAssessment;
  posture?: PosturalAssessment;
  imu?: ImuAssessment;
  recovery?: RecoveryMetrics;
  ignoredTests?: IgnoredTests;

  // 1. Anthropometry & Body Composition
  height: number; // cm
  weight: number; // kg
  waist: number; // cm
  hip: number; // cm

  // 2. Muscular Endurance (Plank removed; kept optional for legacy DB records)
  pushUps: number; // reps count
  curlsUp: number; // reps count
  plankSeconds?: number; // deprecated

  // 3. Maximal Strength (Dynamic Weight + Max Reps -> 1RM)
  threeRmWeight: number; // kg lifted
  threeRmReps?: number; // max reps performed at that weight (defaults to 3 for legacy records)
  threeRmExercise: string;

  // 4. CrossFit Conditioning Benchmark (Cindy AMRAP 20 min: 5 Pull-ups, 10 Push-ups, 15 Air Squats)
  cindyRounds?: number;
  cindyExtraReps?: number;
  ymcaRecoveryHeartRate?: number; // legacy field retained for backward compatibility

  // 5. Dynamic Balance (Y-Balance Test)
  limbLengthRight: number; // cm
  limbLengthLeft: number; // cm
  anteriorRight: number; // cm
  anteriorLeft: number; // cm
  posteromedialRight: number; // cm
  posteromedialLeft: number; // cm
  posterolateralRight: number; // cm
  posterolateralLeft: number; // cm

  // Periodic Assessment Sessions (History & Progress Tracking)
  history?: AssessmentRecord[];
}

export interface AssessmentRecord {
  id: string;
  sessionTitle: string;
  date: string;
  height?: number;
  weight: number;
  waist: number;
  hip: number;
  pushUps: number;
  curlsUp: number;
  plankSeconds?: number;
  threeRmWeight: number;
  threeRmReps?: number;
  threeRmExercise?: string;
  cindyRounds?: number;
  cindyExtraReps?: number;
  ymcaRecoveryHeartRate?: number;
  limbLengthRight?: number;
  limbLengthLeft?: number;
  anteriorRight: number;
  anteriorLeft: number;
  posteromedialRight: number;
  posteromedialLeft: number;
  posterolateralRight: number;
  posterolateralLeft: number;
  notes?: string;
  fms?: FmsAssessment;
  posture?: PosturalAssessment;
  imu?: ImuAssessment;
  recovery?: RecoveryMetrics;
  ignoredTests?: IgnoredTests;
}

export interface CalculatedMetrics {
  // BMI
  bmi: number;
  bmiCategory: 'underweight' | 'normal' | 'overweight' | 'obese1' | 'obese2' | 'obese3';
  bmiCategoryLabelFa: string;
  bmiCategoryLabelEn: string;
  bmiScore: number; // 0-100

  // WHR
  whr: number;
  whrCategory: 'low' | 'moderate' | 'high';
  whrCategoryLabelFa: string;
  whrCategoryLabelEn: string;
  whrScore: number; // 0-100

  // 1RM Estimation (from 3RM)
  estimatedOneRmEpley: number; // kg
  estimatedOneRmBrzycki: number; // kg
  estimatedOneRmAverage: number; // kg
  strengthToWeightRatio: number; // 1RM / Weight
  strengthScore: number; // 0-100
  strengthCategoryLabelFa: string;

  // Push-ups
  pushUpScore: number; // 0-100
  pushUpPercentileLabelFa: string;
  pushUpRating: 'excellent' | 'good' | 'average' | 'fair' | 'poor';

  // Curl-ups
  curlsUpScore: number; // 0-100
  curlsUpRatingLabelFa: string;

  // Deprecated Plank (retained as 0 for legacy compatibility)
  plankScore: number;
  plankRatingLabelFa: string;

  // Muscular Endurance Combined (Push-up + Curl-up, Plank removed)
  muscularEnduranceScore: number; // 0-100

  // CrossFit Cindy Benchmark (Replaces YMCA Step Test)
  cindyTotalReps: number;
  cindyRoundsDisplay: string;
  cindyScore: number; // 0-100
  cindyRatingLabelFa: string;

  // Legacy YMCA aliases mapped to Cindy for backward compatibility
  ymcaScore: number;
  ymcaRatingLabelFa: string;
  estimatedVo2Max: number;
  ymcaRating: 'excellent' | 'good' | 'above_average' | 'average' | 'below_average' | 'poor' | 'very_poor';

  // Gait Pro IMU Sensor Metrics
  imuScore: number; // 0-100 (0 when not measured)
  imuHasData: boolean;
  imuSymmetryDiff: number; // % difference between left and right
  imuHasAsymmetryRisk: boolean; // > 10%
  imuRatingLabelFa: string;

  // Y-Balance Test
  yBalanceRightComposite: number; // %
  yBalanceLeftComposite: number; // %
  yBalanceAverageComposite: number; // %
  anteriorAsymmetry: number; // cm
  hasAnteriorAsymmetryRisk: boolean; // > 4 cm
  compositeAsymmetry: number; // %
  yBalanceScore: number; // 0-100
  yBalanceRatingLabelFa: string;

  // Overall Physical Readiness Index (Dynamically weighted across active tests only)
  overallReadinessScore: number; // 0-100
  activeTestsCount: number;
  ignoredDomainLabelsFa: string[];
  readinessTier: 'elite' | 'excellent' | 'good' | 'moderate' | 'needs_improvement';
  readinessTierLabelFa: string;
  readinessTierLabelEn: string;
  summaryRecommendationFa: string;

  // Domain Scores for Radar / Breakdown (null when ignored)
  domainScores: {
    bodyComposition: number; // 0-100
    muscularEndurance: number; // 0-100
    coreStability: number; // 0-100 (mapped to IMU/Core when available)
    muscularStrength: number; // 0-100
    cardiorespiratory: number; // 0-100 (Cindy)
    dynamicBalance: number; // 0-100 (Y-Balance)
  };
}

export interface FormulaExplanation {
  name: string;
  nameFa: string;
  latexFormula: string;
  excelFormula: string;
  descriptionFa: string;
  inputsUsed: string[];
  calculatedValue: string;
  normativeContextFa: string;
}
