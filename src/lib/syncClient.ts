import { DEFAULT_COUPLE_COUNT, JUDGES, ROUNDS } from '../data/eventConfig';
import {
  AudienceCoupleBoardRow,
  CoupleInfo,
  EventState,
  JudgeId,
  QuizTurnRecord,
  RapidFireLiveState,
  RoundId,
  RoundSubmissionEntry,
  ScoreField,
} from '../types/event';
import { createEmptyEntry, getCoupleGroupIndex } from './scoring';

const STORAGE_KEY = 'jsg_pune_mr_mrs_live_state_v5';
const TOKEN_KEY_PREFIX = 'jsg_pune_token_';
const CLIENT_ID_KEY = 'jsg_pune_rapidfire_client_id';

export type AuthRole = JudgeId | 'admin';

type AuthExpiredListener = (role: AuthRole) => void;
const authExpiredListeners = new Set<AuthExpiredListener>();

export function onAuthExpired(listener: AuthExpiredListener): () => void {
  authExpiredListeners.add(listener);
  return () => {
    authExpiredListeners.delete(listener);
  };
}

function handleAuthFailure(resStatus: number, errMsg: string | undefined, role: AuthRole): void {
  if (resStatus === 401 || (resStatus === 403 && /authentication required|unlock judge panel/i.test(errMsg || ''))) {
    clearAuthToken(role);
    for (const cb of authExpiredListeners) cb(role);
  }
}

export function getClientDeviceId(): string {
  try {
    let id = sessionStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  } catch {
    return 'client-anon';
  }
}

export function getSavedAuthToken(role: AuthRole): string | null {
  try {
    return sessionStorage.getItem(`${TOKEN_KEY_PREFIX}${role}`);
  } catch {
    return null;
  }
}

export function saveAuthToken(role: AuthRole, token: string): void {
  try {
    sessionStorage.setItem(`${TOKEN_KEY_PREFIX}${role}`, token);
  } catch {
    // ignore
  }
}

export function clearAuthToken(role: AuthRole): void {
  try {
    sessionStorage.removeItem(`${TOKEN_KEY_PREFIX}${role}`);
  } catch {
    // ignore
  }
}

export function createFallbackInitialState(): EventState {
  const couples: CoupleInfo[] = [];
  for (let i = 1; i <= DEFAULT_COUPLE_COUNT; i++) {
    couples.push({ srNo: i, name: '' });
  }
  const judgeRounds = {} as Record<
    JudgeId,
    Record<RoundId, Record<number, RoundSubmissionEntry>>
  >;
  for (const j of JUDGES) {
    judgeRounds[j.id] = {} as Record<RoundId, Record<number, RoundSubmissionEntry>>;
    for (const r of ROUNDS) {
      judgeRounds[j.id][r.id] = {};
      for (const c of couples) {
        judgeRounds[j.id][r.id][c.srNo] = createEmptyEntry(r.id);
      }
    }
  }

  const defaultTop10 = [1, 2, 3, 9, 10, 11, 12, 18, 19, 20];
  const topSet = new Set(defaultTop10);
  const audienceBoard: AudienceCoupleBoardRow[] = couples.map((c) => ({
    srNo: c.srNo,
    name: c.name,
    ageGroupIndex: getCoupleGroupIndex(c.srNo),
    isTop10Finalist: topSet.has(c.srNo),
    primaryRoundTotals: {
      rampWalk: null,
      introduction: null,
      gkQuiz: null,
      hunarTalent: null,
      coupleGames: null,
    },
    primaryTotal: 0,
    hasAnyPrimarySubmitted: false,
    finaleRoundTotals: {
      matchFollowing: null,
      danceChance: null,
      rapidFire: null,
      surpriseElement: null,
    },
    finaleTotal: 0,
    hasAnyFinaleSubmitted: false,
  }));

  return {
    schemaVersion: 3,
    version: 1,
    updatedAt: new Date().toISOString(),
    eventTitle: 'MR. & MRS. JSG JODI NO. 1',
    subtitle: 'JSG PUNE PARIWAR',
    couples,
    judgeRounds,
    audienceBoard,
    audienceTableMode: 'primary',
    roundStatuses: {
      rampWalk: 'live',
      introduction: 'live',
      gkQuiz: 'live',
      hunarTalent: 'upcoming',
      coupleGames: 'upcoming',
      matchFollowing: 'upcoming',
      danceChance: 'upcoming',
      rapidFire: 'upcoming',
      surpriseElement: 'upcoming',
    },
    enabledRounds: {
      rampWalk: true,
      introduction: true,
      gkQuiz: true,
      hunarTalent: true,
      coupleGames: true,
      matchFollowing: true,
      danceChance: true,
      rapidFire: true,
      surpriseElement: false,
    },
    unlockedRounds: {
      rampWalk: false,
      introduction: false,
      gkQuiz: false,
      hunarTalent: false,
      coupleGames: false,
      matchFollowing: false,
      danceChance: false,
      rapidFire: false,
      surpriseElement: false,
    },
    allRoundsUnlocked: false,
    surpriseElementEnabled: false,
    top10CoupleNos: defaultTop10,
    top10Locked: false,
    hideRanksOnViewer: false,
    usedQuizQuestionIds: [],
    usedGkPairNos: [],
    quizRecords: {},
  };
}

export function loadLocalCache(): EventState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFallbackInitialState();
    const parsed = JSON.parse(raw);
    if (
      parsed.schemaVersion !== 3 ||
      !Array.isArray(parsed.couples) ||
      parsed.couples.length !== DEFAULT_COUPLE_COUNT
    ) {
      return createFallbackInitialState();
    }
    const base = createFallbackInitialState();
    return {
      ...base,
      ...parsed,
      enabledRounds: { ...base.enabledRounds, ...(parsed.enabledRounds || {}) },
      unlockedRounds: { ...base.unlockedRounds, ...(parsed.unlockedRounds || {}) },
      allRoundsUnlocked: Boolean(parsed.allRoundsUnlocked),
      usedGkPairNos: Array.isArray(parsed.usedGkPairNos) ? parsed.usedGkPairNos : [],
    };
  } catch {
    return createFallbackInitialState();
  }
}

export function saveLocalCache(state: EventState): void {
  try {
    const clean = { ...state };
    delete clean.editHistory;
    delete clean.judgeRounds; // Keep per-judge details strictly out of browser persistent public storage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
}

function headersWithToken(token?: string | null): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h['x-panel-token'] = token;
  return h;
}

export async function apiVerifyLogin(
  role: AuthRole,
  passcode: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, passcode }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Incorrect password' };
    }
    saveAuthToken(role, data.token);
    return { ok: true, token: data.token };
  } catch {
    return { ok: false, error: 'Server unavailable' };
  }
}

export async function apiCheckToken(role: AuthRole): Promise<boolean> {
  const token = getSavedAuthToken(role);
  if (!token) return false;
  try {
    const res = await fetch(`/api/auth/check?role=${role}`, {
      headers: { 'x-panel-token': token },
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.valid);
  } catch {
    return false;
  }
}

export async function apiFetchState(token?: string | null): Promise<EventState | null> {
  try {
    const res = await fetch('/api/state', {
      headers: token ? { 'x-panel-token': token } : {},
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as EventState;
  } catch {
    return null;
  }
}

export async function apiPostJudgeDraft(
  judgeId: JudgeId,
  roundId: RoundId,
  coupleNo: number,
  field: ScoreField,
  value: number
): Promise<{ ok: boolean; error?: string; state?: EventState }> {
  const token = getSavedAuthToken(judgeId) || getSavedAuthToken('admin');
  try {
    const res = await fetch('/api/judge/draft', {
      method: 'POST',
      headers: headersWithToken(token),
      body: JSON.stringify({ judgeId, roundId, coupleNo, field, value }),
    });
    const data = await res.json();
    if (!res.ok) handleAuthFailure(res.status, data.error, judgeId);
    return res.ok ? { ok: true, state: data.state } : { ok: false, error: data.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function apiPostJudgeSubmit(
  judgeId: JudgeId,
  roundId: RoundId,
  coupleNo: number,
  values: Partial<Record<ScoreField, number>>
): Promise<{
  ok: boolean;
  error?: string;
  consensusPending?: boolean;
  consensusSynced?: boolean;
  matchMismatch?: boolean;
  state?: EventState;
}> {
  const token = getSavedAuthToken(judgeId) || getSavedAuthToken('admin');
  try {
    const res = await fetch('/api/judge/submit', {
      method: 'POST',
      headers: headersWithToken(token),
      body: JSON.stringify({ judgeId, roundId, coupleNo, values }),
    });
    const data = await res.json();
    if (!res.ok) handleAuthFailure(res.status, data.error, judgeId);
    return res.ok
      ? {
          ok: true,
          consensusPending: Boolean(data.consensusPending),
          consensusSynced: Boolean(data.consensusSynced),
          matchMismatch: Boolean(data.matchMismatch),
          state: data.state,
        }
      : { ok: false, error: data.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function apiPostJudgeEditMode(
  judgeId: JudgeId,
  roundId: RoundId,
  coupleNo: number,
  isEditing: boolean
): Promise<{ ok: boolean; error?: string; state?: EventState }> {
  const token = getSavedAuthToken(judgeId) || getSavedAuthToken('admin');
  try {
    const res = await fetch('/api/judge/edit-mode', {
      method: 'POST',
      headers: headersWithToken(token),
      body: JSON.stringify({ judgeId, roundId, coupleNo, isEditing }),
    });
    const data = await res.json();
    if (!res.ok) handleAuthFailure(res.status, data.error, judgeId);
    return res.ok ? { ok: true, state: data.state } : { ok: false, error: data.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function apiConsumeQuizQuestion(questionId: number): Promise<EventState | null> {
  const token = getSavedAuthToken('admin');
  try {
    const res = await fetch('/api/stage/consume-question', {
      method: 'POST',
      headers: headersWithToken(token),
      body: JSON.stringify({ questionId }),
    });
    const data = await res.json();
    if (!res.ok) {
      handleAuthFailure(res.status, data.error, 'admin');
      return null;
    }
    return data.state ?? null;
  } catch {
    return null;
  }
}

export async function apiConsumeGkPair(pairNo: number): Promise<EventState | null> {
  const token = getSavedAuthToken('admin');
  try {
    const res = await fetch('/api/stage/consume-gk-pair', {
      method: 'POST',
      headers: headersWithToken(token),
      body: JSON.stringify({ pairNo }),
    });
    const data = await res.json();
    if (!res.ok) {
      handleAuthFailure(res.status, data.error, 'admin');
      return null;
    }
    return data.state ?? null;
  } catch {
    return null;
  }
}

export async function apiPostStageScore(payload: {
  roundId: 'gkQuiz' | 'matchFollowing' | 'rapidFire';
  coupleNo: number;
  perJudgeScore: number;
  turnRecord?: QuizTurnRecord;
  addUsedQuestionIds?: number[];
  addUsedGkPairNos?: number[];
}): Promise<{ ok: boolean; error?: string; state?: EventState }> {
  const token = getSavedAuthToken('admin');
  try {
    const res = await fetch('/api/stage/post-score', {
      method: 'POST',
      headers: headersWithToken(token),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) handleAuthFailure(res.status, data.error, 'admin');
    return res.ok ? { ok: true, state: data.state } : { ok: false, error: data.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function apiAdminAction(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; error?: string; state?: EventState }> {
  const token = getSavedAuthToken('admin');
  try {
    const res = await fetch(`/api/admin/${endpoint}`, {
      method: 'POST',
      headers: headersWithToken(token),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) handleAuthFailure(res.status, data.error, 'admin');
    return res.ok ? { ok: true, state: data.state } : { ok: false, error: data.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

// Two-Device Exclusive Admin Rapid Fire Sync APIs
export async function apiFetchRapidFireLive(): Promise<RapidFireLiveState | null> {
  const token = getSavedAuthToken('admin');
  if (!token) return null;
  try {
    const res = await fetch('/api/admin/rapid-fire-state', {
      headers: { 'x-panel-token': token },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as RapidFireLiveState;
  } catch {
    return null;
  }
}

export async function apiSyncRapidFireLive(
  patch: Partial<RapidFireLiveState>
): Promise<RapidFireLiveState | null> {
  const token = getSavedAuthToken('admin');
  if (!token) return null;
  try {
    const res = await fetch('/api/admin/rapid-fire-sync', {
      method: 'POST',
      headers: headersWithToken(token),
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      handleAuthFailure(res.status, data.error, 'admin');
      return null;
    }
    return data.live ?? null;
  } catch {
    return null;
  }
}
