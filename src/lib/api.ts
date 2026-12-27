import { AthleteData } from '../types/fitness';
import {
  HealthAssessmentPayload,
  HealthAssessmentRecord,
  HealthAssessmentStats,
  HealthAssessmentStatus,
} from '../types/parq';
import {
  CreateRehabCasePayload,
  CreateRehabLogPayload,
  RehabCase,
  RehabCaseWithLogs,
  RehabLog,
  UpdateRehabCasePayload,
} from '../types/rehab';

export interface CoachProfile {
  uid: string;
  username: string;
  displayName: string;
  role: 'head_coach' | 'coach';
}

const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

let activeCsrfToken: string | null = null;

function readCookie(name: string): string | undefined {
  return document.cookie
    .split(';')
    .map(item => item.trim().split('='))
    .find(([key]) => decodeURIComponent(key) === name)?.[1];
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || 'GET').toUpperCase();
  const csrf = readCookie('boxjavan_csrf') || activeCsrfToken;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrf ? { 'X-CSRF-Token': decodeURIComponent(csrf) } : {}),
    ...(init.headers as Record<string, string> || {}),
  };

  const response = await fetch(`${apiBase}/api${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.message || 'ارتباط با سرور ناموفق بود.');
  }
  return body as T;
}

export async function signInCoach(username: string, password: string): Promise<CoachProfile> {
  const result = await request<{ coach: CoachProfile; csrfToken?: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  if (result.csrfToken) {
    activeCsrfToken = result.csrfToken;
  }
  return result.coach;
}

export async function signOutCoach(): Promise<void> {
  await request<{ ok: true }>('/auth/logout', { method: 'POST' });
  activeCsrfToken = null;
}

export function subscribeToAuthState(onChange: (coach: CoachProfile | null) => void) {
  let active = true;
  request<CoachProfile & { csrfToken?: string }>('/auth/me')
    .then(value => {
      if (!active) return;
      if (value?.csrfToken) {
        activeCsrfToken = value.csrfToken;
      }
      onChange(value);
    })
    .catch(() => active && onChange(null));

  return () => {
    active = false;
  };
}

export const fetchAllAthletes = () => request<AthleteData[]>('/athletes');
export const syncAthletes = (athletes: AthleteData[]) =>
  request<{ ok: true; count: number }>('/athletes/sync', {
    method: 'POST',
    body: JSON.stringify({ athletes }),
  });
export const deleteAthlete = (id: string) =>
  request<{ ok: true }>(`/athletes/${encodeURIComponent(id)}`, { method: 'DELETE' });

export interface ManagedCoach {
  id: string;
  username: string;
  displayName: string;
  role: 'head_coach' | 'coach';
  isActive: boolean;
  createdAt: string;
}

export const changePassword = (currentPassword: string, newPassword: string) =>
  request<{ ok: true }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
export const fetchCoaches = () => request<ManagedCoach[]>('/coaches');
export const createCoach = (data: {
  username: string;
  displayName: string;
  password: string;
  role: 'head_coach' | 'coach';
}) =>
  request<{ ok: true }>('/coaches', {
    method: 'POST',
    body: JSON.stringify(data),
  });
export const updateCoach = (
  id: string,
  data: { displayName: string; role: 'head_coach' | 'coach'; isActive: boolean }
) =>
  request<{ ok: true }>(`/coaches/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const fetchHealthAssessments = (params?: {
  riskLevel?: string;
  status?: string;
  athleteId?: string;
  search?: string;
}) => {
  const qs = new URLSearchParams();
  if (params?.riskLevel && params.riskLevel !== 'ALL') qs.set('riskLevel', params.riskLevel);
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.athleteId) qs.set('athleteId', params.athleteId);
  if (params?.search) qs.set('search', params.search);
  const query = qs.toString();
  return request<{ items: HealthAssessmentRecord[]; stats: HealthAssessmentStats }>(
    `/health-assessments${query ? `?${query}` : ''}`
  );
};

export const createHealthAssessment = (payload: HealthAssessmentPayload) =>
  request<HealthAssessmentRecord>('/health-assessments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const reviewHealthAssessment = (
  id: string,
  data: { status: HealthAssessmentStatus; trainerNotes: string; trainerDecision: string; trainerName?: string }
) =>
  request<{ ok: true; status: HealthAssessmentStatus }>(`/health-assessments/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const deleteHealthAssessment = (id: string) =>
  request<{ ok: true }>(`/health-assessments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

export interface YBalanceServerRecord {
  id: string;
  athleteId: string;
  category: string;
  date: string;
  limbLengthRightCm: number;
  limbLengthLeftCm: number;
  anteriorRightCm: number;
  anteriorLeftCm: number;
  posteromedialRightCm: number;
  posteromedialLeftCm: number;
  posterolateralRightCm: number;
  posterolateralLeftCm: number;
  compositeRightPct: number;
  compositeLeftPct: number;
  anteriorAsymmetryCm: number;
  riskLevel: 'GREEN' | 'YELLOW' | 'RED';
  notes?: string;
  createdAt?: string;
}

export const fetchYBalanceAssessments = (athleteId?: string) =>
  request<YBalanceServerRecord[]>(
    `/y-balance${athleteId ? `?athleteId=${encodeURIComponent(athleteId)}` : ''}`
  );

export const saveYBalanceAssessment = (payload: {
  athleteId: string;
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
}) =>
  request<YBalanceServerRecord>('/y-balance', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

// Dedicated Rehabilitation & Sports Injuries API
export const fetchRehabCases = () => request<RehabCase[]>('/rehab/cases');

export const fetchRehabCaseDetail = (id: string) =>
  request<RehabCaseWithLogs>(`/rehab/cases/${encodeURIComponent(id)}`);

export const createRehabCase = (payload: CreateRehabCasePayload) =>
  request<RehabCaseWithLogs>('/rehab/cases', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateRehabCase = (id: string, payload: UpdateRehabCasePayload) =>
  request<RehabCaseWithLogs>(`/rehab/cases/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const deleteRehabCase = (id: string) =>
  request<{ ok: true }>(`/rehab/cases/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

export const fetchRehabCaseLogs = (caseId: string) =>
  request<RehabLog[]>(`/rehab/cases/${encodeURIComponent(caseId)}/logs`);

export const createRehabLog = (caseId: string, payload: CreateRehabLogPayload) =>
  request<RehabLog>(`/rehab/cases/${encodeURIComponent(caseId)}/logs`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const deleteRehabLog = (caseId: string, logId: string) =>
  request<{ ok: true }>(`/rehab/cases/${encodeURIComponent(caseId)}/logs/${encodeURIComponent(logId)}`, {
    method: 'DELETE',
  });
