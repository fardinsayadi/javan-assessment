import { AthleteData } from '../types/fitness';

export interface AthleteDraftRecord {
  athleteId: string;
  data: AthleteData;
  savedAt: string;
}

const DRAFT_PREFIX = 'draft_assessment_';

export function getDraftKey(athleteId: string): string {
  return `${DRAFT_PREFIX}${athleteId}`;
}

export function saveAthleteDraft(athleteId: string, data: AthleteData): void {
  if (!athleteId) return;
  try {
    const payload: AthleteDraftRecord = {
      athleteId,
      data,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(getDraftKey(athleteId), JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions safely
  }
}

export function loadAthleteDraft(athleteId: string): AthleteDraftRecord | null {
  if (!athleteId) return null;
  try {
    const raw = window.localStorage.getItem(getDraftKey(athleteId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AthleteDraftRecord>;
    if (!parsed || !parsed.data || typeof parsed.data !== 'object' || parsed.data.id !== athleteId) {
      return null;
    }
    return {
      athleteId,
      data: parsed.data as AthleteData,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function clearAthleteDraft(athleteId: string): void {
  if (!athleteId) return;
  try {
    window.localStorage.removeItem(getDraftKey(athleteId));
  } catch {
    // Ignore storage errors
  }
}

export function clearAllAthleteDrafts(athleteIds: string[]): void {
  for (const id of athleteIds) {
    clearAthleteDraft(id);
  }
}

export function formatJalaliDateTime(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return '—';
  const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString('fa-IR');
  }
}
