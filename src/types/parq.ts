export type RiskLevel = 'GREEN' | 'YELLOW' | 'RED';
export type HealthAssessmentStatus = 'PENDING' | 'APPROVED' | 'REFERRAL_NEEDED' | 'CONDITIONAL';

export interface RiskFlag {
  source: string;
  level: 'HIGH' | 'MODERATE' | 'LOW';
  message: string;
}

export interface RiskResult {
  riskLevel: RiskLevel;
  riskTitle: string;
  recommendation: string;
  positiveParqCount: number;
  flags: RiskFlag[];
  warnings: RiskFlag[];
}

export interface BmiResult {
  bmi: number | null;
  category: string;
}

export interface MedicationItem {
  name: string;
  dosage: string;
  reason: string;
}

export interface HealthAssessmentPayload {
  athleteId?: string | null;
  personal: {
    fullName: string;
    gender: string;
    phone: string;
    birthDate: string;
    age: number;
    height: number;
    weight: number;
    doctorName: string;
    doctorPhone: string;
    physiotherapistName: string;
  };
  parq: Record<string, boolean | string>;
  lifestyle: {
    occupation: string;
    specialShoes: string;
    prolongedSitting: boolean;
    repetitiveMovement: boolean;
    repetitiveMovementDesc: string;
    stressLevel: number;
    recreation: string;
    hobbies: string[];
  };
  injuries: {
    affectedAreas: string[];
    injuryType: string;
    occurrenceTime: string;
    hasSymptoms: boolean;
  };
  surgeries: {
    hadSurgery: boolean;
    surgeryType: string;
    surgeryDate: string;
  };
  medicalConditions: {
    chronicConditions: string[];
  };
  medications: MedicationItem[];
  signature: string | null;
}

export interface HealthAssessmentReview {
  trainerName: string;
  trainerNotes: string;
  trainerDecision: string;
  reviewedAt: string;
}

export interface HealthAssessmentRecord extends HealthAssessmentPayload {
  id: string;
  trackingCode: string | null;
  status: HealthAssessmentStatus;
  riskLevel: RiskLevel;
  bmi: number | null;
  bmiResult?: BmiResult;
  riskResult?: RiskResult;
  review?: HealthAssessmentReview;
  createdAt?: string;
  updatedAt?: string;
}

export interface HealthAssessmentStats {
  total: number;
  highRisk: number;
  moderateRisk: number;
  lowRisk: number;
  pendingReviews: number;
}
