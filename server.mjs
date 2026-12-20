import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 5175);
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'event-state.json');
const SECRET_FILE = path.join(DATA_DIR, '.auth-secret');
const MEDIA_DIR = path.join(__dirname, 'media');
const DIST_DIR = path.join(__dirname, 'dist');
const PUBLIC_DIR = path.join(__dirname, 'public');

const PASSCODES = {
  mansvi: 'Mishty123',
  kamlesh: 'Kamlesh123',
  manesh: 'Manesh123',
  admin: 'Saksham@123',
};

const OFFICIAL_COUPLE_NAMES = {
  1: 'Rajat Kumat & Surekha Kumat',
  2: 'Shreyas Shah & Monika Shah',
  3: 'Ketan Jain & Mitisha Jain',
  4: 'Pratik Dilip Shah & Kajal Pratik Shah',
  5: 'Suraj Bharat Shah & Tejaswini Shah',
  6: 'Pratik Devendra Mehta & Bhakti Pratik Mehta',
  7: 'Amit Jain & Sapna Jain',
  8: 'Dhanpal Bhandari & Anju Bhandari',
  9: 'Sachin Khivansara & Shital Khivansara',
  10: 'Sagar Dilip Mehta & Swati Sagar Mehta',
  11: 'Tanmay Ajit Shah & Sushmita Shah',
  12: 'Ashok Keshavlal Oswal & Pooja Ashok Oswal',
  13: 'Arun Rathod & Ashika Rathod',
  14: 'Rahul Kataria & Alpana Kataria',
  15: 'Sanjay Oswal & Amruta Oswal',
  16: 'Bipin Bora & Smita Bora',
  17: 'Abhay Gandhi & Poornima Gandhi',
  18: 'Pradeep Mehta & Priti Mehta',
  19: 'Sachin Shah & Reshma Sachin Shah',
  20: 'Mahesh R. Shah & Kanchan M. Shah',
  21: 'Shewantilal Oswal & Bharati Oswal',
  22: 'Anup Shah & Swati Shah',
  23: 'Suhas R. Shah & Sunila Suhas Shah',
};

const JUDGE_NAMES = {
  mansvi: 'Mansvi Kucheria',
  kamlesh: 'Kamlesh Motiwale',
  manesh: 'Manesh Shah',
};

const JUDGES = ['mansvi', 'kamlesh', 'manesh'];
const COMBO_ROUND_IDS = ['rampWalk', 'introduction', 'gkQuiz'];
const ALWAYS_OPEN_ROUNDS = ['gkQuiz', 'rapidFire'];

const AGE_GROUPS = [
  { id: 1, min: 1, max: 8, quota: 3 },
  { id: 2, min: 9, max: 17, quota: 4 },
  { id: 3, min: 18, max: 23, quota: 3 },
];

const CRITERIA = {
  style: { label: 'Style', min: 0, max: 100, roundId: 'rampWalk' },
  walk: { label: 'Walk', min: 0, max: 100, roundId: 'rampWalk' },
  dressing: { label: 'Dressing', min: 0, max: 100, roundId: 'rampWalk' },
  confidence: { label: 'Confidence', min: 0, max: 150, roundId: 'introduction' },
  intro: { label: 'Introduction', min: 0, max: 150, roundId: 'introduction' },
  gkQuiz: { label: 'GK + Logic Quiz', min: 0, max: 200, roundId: 'gkQuiz' },
  talent: { label: 'Hunar / Talent', min: 0, max: 200, roundId: 'hunarTalent' },
  games: { label: 'Couple Games', min: 0, max: 100, roundId: 'coupleGames' },
  matchScore: { label: 'Match the Following', min: -100, max: 200, step: 50, roundId: 'matchFollowing' },
  danceScore: { label: 'Dance Pe Chance Maar Le', min: 0, max: 200, roundId: 'danceChance' },
  rapidScore: { label: 'Rapid Fire', min: -500, max: 1000, roundId: 'rapidFire' },
  surpriseScore: { label: 'Surprise Element (Real Se Real Talk)', min: 0, max: 200, roundId: 'surpriseElement' },
};

// Chronological Sequence: Primary R1..R5 -> GF1 Match -> GF2 Dance -> Final Rapid Fire -> Surprise Element (LAST)
const ROUNDS_ORDER = [
  { id: 'rampWalk', stage: 'primary', name: 'Round 1: Ramp Walk', shortName: 'Ramp Walk', criteria: ['style', 'walk', 'dressing'] },
  { id: 'introduction', stage: 'primary', name: 'Round 2: Introduction', shortName: 'Introduction', criteria: ['confidence', 'intro'] },
  { id: 'gkQuiz', stage: 'primary', name: 'Round 3: GK Quiz', shortName: 'GK Quiz', criteria: ['gkQuiz'] },
  { id: 'hunarTalent', stage: 'primary', name: 'Round 4: Hunar / Talent', shortName: 'Hunar / Talent', criteria: ['talent'] },
  { id: 'coupleGames', stage: 'primary', name: 'Round 5: Couple Games', shortName: 'Couple Games', criteria: ['games'] },
  { id: 'matchFollowing', stage: 'finale', name: 'GF1: Match the Following', shortName: 'GF1: Match Following', criteria: ['matchScore'] },
  { id: 'danceChance', stage: 'finale', name: 'GF2: Dance Pe Chance Maar Le', shortName: 'GF2: Dance Pe Chance', criteria: ['danceScore'] },
  { id: 'rapidFire', stage: 'finale', name: 'Final Round: Rapid Fire Round', shortName: 'Rapid Fire', criteria: ['rapidScore'] },
  { id: 'surpriseElement', stage: 'finale', name: 'Surprise Element Round: Real Se Real Talk', shortName: 'Surprise Element', optional: true, criteria: ['surpriseScore'] },
];

const VALID_STATUSES = ['completed', 'live', 'upcoming'];
const TOTAL_COUPLES = 23;

function ensureSecret() {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim()) {
    return process.env.AUTH_SECRET.trim();
  }
  // Deterministic secret derived from PASSCODES so tokens remain valid across server restarts & Render deploys!
  return crypto
    .createHmac('sha256', PASSCODES.admin)
    .update(`jsg-pune-pariwar-session-key-${PASSCODES.mansvi}-${PASSCODES.kamlesh}-${PASSCODES.manesh}`)
    .digest('hex');
}

const AUTH_SECRET = ensureSecret();

function signToken(role) {
  const payload = `${role}:${Date.now()}`;
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('hex');
  return Buffer.from(`${payload}:${sig}`).toString('base64url');
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const decoded = Buffer.from(token.trim(), 'base64url').toString('utf-8');
    const parts = decoded.split(':');
    if (parts.length !== 3) return null;
    const [role, ts, sig] = parts;
    if (!(role in PASSCODES)) return null;
    const expected = crypto.createHmac('sha256', AUTH_SECRET).update(`${role}:${ts}`).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return role;
  } catch {
    return null;
  }
}

function createEmptyEntry(roundId) {
  const rMeta = ROUNDS_ORDER.find((r) => r.id === roundId);
  const draft = {};
  if (rMeta) {
    for (const k of rMeta.criteria) draft[k] = 0;
  }
  return {
    draft,
    submitted: null,
    isSubmitted: false,
    isEditing: false,
    submittedAt: null,
    pendingMatchScore: null,
  };
}

function createInitialState() {
  const couples = [];
  for (let i = 1; i <= TOTAL_COUPLES; i++) {
    couples.push({ srNo: i, name: '' });
  }
  const judgeRounds = {};
  for (const j of JUDGES) {
    judgeRounds[j] = {};
    for (const r of ROUNDS_ORDER) {
      judgeRounds[j][r.id] = {};
      for (const c of couples) {
        judgeRounds[j][r.id][c.srNo] = createEmptyEntry(r.id);
      }
    }
  }
  return {
    schemaVersion: 3,
    coupleLimitApplied: TOTAL_COUPLES,
    version: 1,
    updatedAt: new Date().toISOString(),
    eventTitle: 'MR. & MRS. JSG JODI NO. 1',
    subtitle: 'JSG PUNE PARIWAR',
    couples,
    judgeRounds,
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
    top10CoupleNos: [1, 2, 3, 9, 10, 11, 12, 18, 19, 20],
    top10Locked: false,
    hideRanksOnViewer: false,
    usedQuizQuestionIds: [],
    usedGkPairNos: [],
    quizRecords: {},
    editHistory: [],
  };
}

function saveStateAtomic(nextState) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(nextState, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STATE_FILE);
}

function loadState() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STATE_FILE)) {
    const init = createInitialState();
    saveStateAtomic(init);
    return init;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
    if (parsed.schemaVersion !== 3) {
      const init = createInitialState();
      if (Array.isArray(parsed.usedQuizQuestionIds)) {
        init.usedQuizQuestionIds = parsed.usedQuizQuestionIds;
      }
      saveStateAtomic(init);
      return init;
    }
    const base = createInitialState();
    const rawCouples = Array.isArray(parsed.couples)
      ? parsed.couples.filter((c) => Number(c.srNo) >= 1 && Number(c.srNo) <= TOTAL_COUPLES)
      : [];
    const bySr = new Map(rawCouples.map((c) => [Number(c.srNo), c]));
    const normalizedCouples = base.couples.map((bc) => bySr.get(bc.srNo) || bc);
    const merged = {
      ...base,
      ...parsed,
      coupleLimitApplied: TOTAL_COUPLES,
      couples: normalizedCouples,
      roundStatuses: { ...base.roundStatuses, ...(parsed.roundStatuses || {}) },
      enabledRounds: {
        ...base.enabledRounds,
        ...(parsed.enabledRounds || {}),
        gkQuiz: true,
        rapidFire: true,
        surpriseElement:
          parsed.enabledRounds && typeof parsed.enabledRounds.surpriseElement === 'boolean'
            ? parsed.enabledRounds.surpriseElement
            : Boolean(parsed.surpriseElementEnabled),
      },
      unlockedRounds: { ...base.unlockedRounds, ...(parsed.unlockedRounds || {}) },
      allRoundsUnlocked: Boolean(parsed.allRoundsUnlocked),
      usedQuizQuestionIds: Array.isArray(parsed.usedQuizQuestionIds) ? parsed.usedQuizQuestionIds : [],
      usedGkPairNos: Array.isArray(parsed.usedGkPairNos) ? parsed.usedGkPairNos : [],
      quizRecords: parsed.quizRecords && typeof parsed.quizRecords === 'object' ? parsed.quizRecords : {},
      editHistory: Array.isArray(parsed.editHistory) ? parsed.editHistory : [],
    };
    for (const j of JUDGES) {
      merged.judgeRounds[j] = merged.judgeRounds[j] || {};
      for (const r of ROUNDS_ORDER) {
        merged.judgeRounds[j][r.id] = merged.judgeRounds[j][r.id] || {};
        for (const c of merged.couples) {
          if (!merged.judgeRounds[j][r.id][c.srNo]) {
            merged.judgeRounds[j][r.id][c.srNo] = createEmptyEntry(r.id);
          } else {
            merged.judgeRounds[j][r.id][c.srNo].pendingMatchScore =
              merged.judgeRounds[j][r.id][c.srNo].pendingMatchScore ?? null;
          }
        }
      }
    }
    return merged;
  } catch (err) {
    console.error('State load error, recreating clean state:', err);
    const init = createInitialState();
    saveStateAtomic(init);
    return init;
  }
}

let currentState = loadState();
const publicSseClients = new Set();
const rapidFireSseClients = new Set();

// Live 2-Device Exclusive Admin Sync State ONLY for Rapid Fire Quiz
let rapidFireLive = {
  syncVersion: 1,
  serverNowMs: Date.now(),
  originClientId: 'server-init',
  selectedCoupleNo: 1,
  roundPhase: 'idle',
  finishReason: null,
  turnRemainingMs: 120_000,
  qRemainingMs: 30_000,
  currentQuestionId: null,
  answeredCurrent: false,
  selectedOptionIdx: null,
  timedOutCurrent: false,
  turnEntries: [],
  turnSubmitted: false,
  videoCorner: 'right',
  shuffleDraw: true,
  scrollPercent: 0,
  lastActionLabel: null,
  lastActionAtMs: 0,
};

function broadcastRapidFireLive() {
  const payload = `event: rapidfire\ndata: ${JSON.stringify({
    ...rapidFireLive,
    serverNowMs: Date.now(),
  })}\n\n`;
  for (const res of rapidFireSseClients) {
    try {
      res.write(payload);
    } catch {
      rapidFireSseClients.delete(res);
    }
  }
}

function snapTenTable(field, raw) {
  const meta = CRITERIA[field];
  if (!meta) return 0;
  const num = Number(raw);
  if (!Number.isFinite(num)) return 0;
  const step = meta.step || 10;
  const snapped = Math.round(num / step) * step;
  const clamped = Math.max(meta.min, Math.min(meta.max, snapped));
  return clamped === 0 ? 0 : clamped;
}

function getAgeGroupIndex(srNo) {
  if (srNo <= 8) return 1;
  if (srNo <= 17) return 2;
  return 3;
}

/** Category-Balanced Top 10 Selection: Top 3 (1-8) + Top 4 (9-17) + Top 3 (18-23) */
function getEffectiveTop10(state) {
  if (state.top10Locked && Array.isArray(state.top10CoupleNos) && state.top10CoupleNos.length > 0) {
    return state.top10CoupleNos;
  }
  const primaryIds = ROUNDS_ORDER.filter((r) => r.stage === 'primary').map((r) => r.id);
  const selected = [];

  for (const grp of AGE_GROUPS) {
    const scored = state.couples
      .filter((c) => c.srNo >= grp.min && c.srNo <= grp.max)
      .map((c) => {
        let total = 0;
        let subCount = 0;
        for (const rId of primaryIds) {
          if (!isRoundEnabledServer(state, rId)) continue;
          const rMeta = ROUNDS_ORDER.find((r) => r.id === rId);
          for (const j of JUDGES) {
            const entry = state.judgeRounds[j]?.[rId]?.[c.srNo];
            if (entry?.isSubmitted && entry.submitted) {
              subCount += 1;
              for (const k of rMeta.criteria) total += entry.submitted[k] ?? 0;
            }
          }
        }
        return { srNo: c.srNo, total, subCount };
      });
    scored.sort((a, b) => b.total - a.total || b.subCount - a.subCount || a.srNo - b.srNo);
    selected.push(...scored.slice(0, grp.quota).map((s) => s.srNo));
  }
  return selected;
}

function getEligibleCoupleNos(state, roundId) {
  const rMeta = ROUNDS_ORDER.find((r) => r.id === roundId);
  if (!rMeta || rMeta.stage === 'primary') {
    return state.couples.map((c) => c.srNo);
  }
  return getEffectiveTop10(state);
}

function isRoundEnabledServer(state, roundId) {
  if (ALWAYS_OPEN_ROUNDS.includes(roundId)) return true;
  if (roundId === 'surpriseElement' && !state.surpriseElementEnabled) return false;
  return state.enabledRounds ? state.enabledRounds[roundId] !== false : true;
}

function isRoundUnlockedOverrideServer(state, roundId) {
  if (ALWAYS_OPEN_ROUNDS.includes(roundId)) return true;
  return Boolean(state.allRoundsUnlocked || state.unlockedRounds?.[roundId]);
}

function checkMacroRoundGate(state, targetRoundId) {
  if (isRoundUnlockedOverrideServer(state, targetRoundId)) return { allowed: true };
  const activeRounds = ROUNDS_ORDER.filter(
    (r) => (!r.optional || state.surpriseElementEnabled) && isRoundEnabledServer(state, r.id)
  );
  const targetIdx = activeRounds.findIndex((r) => r.id === targetRoundId);
  if (targetIdx <= 0) return { allowed: true };
  if (COMBO_ROUND_IDS.includes(targetRoundId)) return { allowed: true };

  for (let i = 0; i < targetIdx; i++) {
    const prev = activeRounds[i];
    if (ALWAYS_OPEN_ROUNDS.includes(prev.id)) continue;
    const eligible = getEligibleCoupleNos(state, prev.id);
    for (const j of JUDGES) {
      for (const sr of eligible) {
        const entry = state.judgeRounds[j]?.[prev.id]?.[sr];
        if (!entry || !entry.isSubmitted) {
          return {
            allowed: false,
            blockingRoundId: prev.id,
            blockingRoundName: prev.name,
            pendingJudge: JUDGE_NAMES[j],
            pendingCoupleNo: sr,
          };
        }
      }
    }
  }
  return { allowed: true };
}

function checkCoupleRoundAccessServer(state, judgeId, roundId, coupleNo) {
  if (!isRoundEnabledServer(state, roundId)) {
    const rMeta = ROUNDS_ORDER.find((r) => r.id === roundId);
    return {
      allowed: false,
      status: 403,
      message: `${rMeta?.name || roundId} is currently disabled by Exclusive Admin.`,
    };
  }

  const macro = checkMacroRoundGate(state, roundId);
  if (!macro.allowed) {
    return {
      allowed: false,
      status: 409,
      message: `Round locked until all judges submit ${macro.blockingRoundName} (Pending: ${macro.pendingJudge} #${macro.pendingCoupleNo})`,
    };
  }

  const eligible = getEligibleCoupleNos(state, roundId);
  const couplePos = eligible.indexOf(coupleNo);
  if (couplePos === -1) {
    return { allowed: false, status: 400, message: `Couple #${coupleNo} is not eligible in this round.` };
  }

  if (isRoundUnlockedOverrideServer(state, roundId) || roundId === 'danceChance') {
    return { allowed: true };
  }

  const isCombo = COMBO_ROUND_IDS.includes(roundId);
  const enabledCombo = COMBO_ROUND_IDS.filter(
    (rId) => !ALWAYS_OPEN_ROUNDS.includes(rId) && isRoundEnabledServer(state, rId)
  );
  const roundsForPrev = isCombo ? (enabledCombo.length > 0 ? enabledCombo : [roundId]) : [roundId];

  if (couplePos > 0) {
    for (let idx = 0; idx < couplePos; idx++) {
      const prevSr = eligible[idx];
      for (const reqRound of roundsForPrev) {
        if (!state.judgeRounds[judgeId]?.[reqRound]?.[prevSr]?.isSubmitted) {
          const prevLabel = prevSr === 1 ? 'one' : `#${prevSr}`;
          const rMeta = ROUNDS_ORDER.find((r) => r.id === reqRound);
          return {
            allowed: false,
            status: 409,
            message: `Submit ${prevLabel} first! (Couple #${prevSr} • ${rMeta?.shortName || reqRound} must be submitted before #${coupleNo}.)`,
          };
        }
      }
    }

    for (let idx = 0; idx < couplePos; idx++) {
      const prevSr = eligible[idx];
      const missing = new Set();
      for (const j of JUDGES) {
        for (const reqRound of roundsForPrev) {
          if (!state.judgeRounds[j]?.[reqRound]?.[prevSr]?.isSubmitted) {
            missing.add(JUDGE_NAMES[j].split(' ')[0]);
          }
        }
      }
      if (missing.size > 0) {
        return {
          allowed: false,
          status: 409,
          message: `Upcoming Couple #${coupleNo} is locked until all judges submit Couple #${prevSr} (Pending: ${Array.from(missing).join(', ')}).`,
        };
      }
    }
  }

  if (isCombo) {
    const comboPos = enabledCombo.indexOf(roundId);
    for (let k = 0; k < comboPos; k++) {
      const prevComboRound = enabledCombo[k];
      const prevMeta = ROUNDS_ORDER.find((r) => r.id === prevComboRound);
      if (!state.judgeRounds[judgeId]?.[prevComboRound]?.[coupleNo]?.isSubmitted) {
        return {
          allowed: false,
          status: 409,
          message: `Submit ${prevMeta?.name || prevComboRound} for Couple #${coupleNo} first!`,
        };
      }
      const missingOther = JUDGES.filter(
        (j) => !state.judgeRounds[j]?.[prevComboRound]?.[coupleNo]?.isSubmitted
      ).map((j) => JUDGE_NAMES[j].split(' ')[0]);
      if (missingOther.length > 0) {
        return {
          allowed: false,
          status: 409,
          message: `Locked: Waiting for ${missingOther.join(', ')} to submit ${prevMeta?.name || prevComboRound} for Couple #${coupleNo}.`,
        };
      }
    }
  }

  return { allowed: true };
}

/** Pre-aggregates published totals cleanly without exposing individual judge marks! */
function buildAudienceBoard(state) {
  const topSet = new Set(getEffectiveTop10(state));
  const primaryIds = ['rampWalk', 'introduction', 'gkQuiz', 'hunarTalent', 'coupleGames'];
  const finaleIds = ['matchFollowing', 'danceChance', 'rapidFire', 'surpriseElement'];

  return state.couples.map((c) => {
    const primaryRoundTotals = {};
    let primaryTotal = 0;
    let hasAnyPrimarySubmitted = false;

    for (const rId of primaryIds) {
      if (!isRoundEnabledServer(state, rId)) {
        primaryRoundTotals[rId] = null;
        continue;
      }
      const rMeta = ROUNDS_ORDER.find((r) => r.id === rId);
      let rSum = 0;
      let anySub = false;
      for (const j of JUDGES) {
        const entry = state.judgeRounds[j]?.[rId]?.[c.srNo];
        if (entry?.isSubmitted && entry.submitted) {
          anySub = true;
          hasAnyPrimarySubmitted = true;
          for (const k of rMeta.criteria) rSum += entry.submitted[k] ?? 0;
        }
      }
      primaryRoundTotals[rId] = anySub ? rSum : null;
      if (anySub) primaryTotal += rSum;
    }

    const finaleRoundTotals = {};
    let finaleTotal = 0;
    let hasAnyFinaleSubmitted = false;

    for (const rId of finaleIds) {
      if (!isRoundEnabledServer(state, rId)) {
        finaleRoundTotals[rId] = null;
        continue;
      }
      const rMeta = ROUNDS_ORDER.find((r) => r.id === rId);
      let rSum = 0;
      let anySub = false;
      for (const j of JUDGES) {
        const entry = state.judgeRounds[j]?.[rId]?.[c.srNo];
        if (entry?.isSubmitted && entry.submitted) {
          anySub = true;
          hasAnyFinaleSubmitted = true;
          for (const k of rMeta.criteria) rSum += entry.submitted[k] ?? 0;
        }
      }
      finaleRoundTotals[rId] = anySub ? rSum : null;
      if (anySub) finaleTotal += rSum;
    }

    return {
      srNo: c.srNo,
      name: c.name,
      ageGroupIndex: getAgeGroupIndex(c.srNo),
      isTop10Finalist: topSet.has(c.srNo),
      primaryRoundTotals,
      primaryTotal,
      hasAnyPrimarySubmitted,
      finaleRoundTotals,
      finaleTotal,
      hasAnyFinaleSubmitted,
    };
  });
}

/** Public Audience Snapshot: STRICTLY omits ALL judgeRounds & editHistory so audience cannot inspect which judge marked what! */
function getPublicStateSnapshot() {
  const { editHistory: _h, judgeRounds: _jr, ...rest } = currentState;
  return {
    ...rest,
    top10CoupleNos: getEffectiveTop10(currentState),
    audienceBoard: buildAudienceBoard(currentState),
  };
}

function getAuthorizedState(role) {
  const audienceBoard = buildAudienceBoard(currentState);
  const top10 = getEffectiveTop10(currentState);

  if (role === 'admin') {
    return {
      ...currentState,
      top10CoupleNos: top10,
      audienceBoard,
    };
  }

  if (JUDGES.includes(role)) {
    // Judge receives ONLY their own draft+submitted marks, plus boolean `isSubmitted` (NO numeric marks) of other judges for gate sync!
    const safeRounds = {};
    for (const j of JUDGES) {
      if (j === role) {
        safeRounds[j] = currentState.judgeRounds[j];
      } else {
        safeRounds[j] = {};
        for (const r of ROUNDS_ORDER) {
          safeRounds[j][r.id] = {};
          for (const c of currentState.couples) {
            const e = currentState.judgeRounds[j]?.[r.id]?.[c.srNo] || createEmptyEntry(r.id);
            safeRounds[j][r.id][c.srNo] = {
              draft: {},
              submitted: null,
              isSubmitted: Boolean(e.isSubmitted),
              isEditing: false,
              submittedAt: e.submittedAt || null,
              hasPendingMatch: e.pendingMatchScore !== null && e.pendingMatchScore !== undefined,
            };
          }
        }
      }
    }
    const { editHistory: _h, ...rest } = currentState;
    return {
      ...rest,
      top10CoupleNos: top10,
      audienceBoard,
      judgeRounds: safeRounds,
    };
  }

  return getPublicStateSnapshot();
}

function broadcastPublicState() {
  const payload = `event: state\ndata: ${JSON.stringify(getPublicStateSnapshot())}\n\n`;
  for (const res of publicSseClients) {
    try {
      res.write(payload);
    } catch {
      publicSseClients.delete(res);
    }
  }
}

function touchAndSave() {
  currentState.version = (currentState.version || 0) + 1;
  currentState.updatedAt = new Date().toISOString();
  saveStateAtomic(currentState);
  broadcastPublicState();
}

function ensureEntry(judgeId, roundId, srNo) {
  if (!currentState.judgeRounds[judgeId]) currentState.judgeRounds[judgeId] = {};
  if (!currentState.judgeRounds[judgeId][roundId]) currentState.judgeRounds[judgeId][roundId] = {};
  if (!currentState.judgeRounds[judgeId][roundId][srNo]) {
    currentState.judgeRounds[judgeId][roundId][srNo] = createEmptyEntry(roundId);
  }
  return currentState.judgeRounds[judgeId][roundId][srNo];
}

function appendAudit(actor, judgeId, coupleNo, roundId, field, oldValue, newValue) {
  if (oldValue === newValue) return;
  const rMeta = ROUNDS_ORDER.find((r) => r.id === roundId);
  currentState.editHistory = currentState.editHistory || [];
  currentState.editHistory.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    actor,
    judgeId,
    judgeName: JUDGE_NAMES[judgeId],
    coupleNo,
    roundId,
    roundName: rMeta ? rMeta.name : roundId,
    field,
    fieldLabel: CRITERIA[field]?.label || field,
    oldValue,
    newValue,
  });
  if (currentState.editHistory.length > 500) {
    currentState.editHistory.length = 500;
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2_000_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(obj));
}

function streamRangeFile(req, res, filePath, contentType) {
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('File not found');
    return;
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;
  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? Math.min(parseInt(parts[1], 10), fileSize - 1) : fileSize - 1;
    if (Number.isNaN(start) || start >= fileSize || end < start) {
      res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Accept-Ranges': 'bytes',
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

function generateCsvReport() {
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const activeRounds = ROUNDS_ORDER.filter(
    (r) => (!r.optional || currentState.surpriseElementEnabled) && isRoundEnabledServer(currentState, r.id)
  );
  const headers = ['Sr.No.', 'Couple Name', 'Age Group', 'Stage Qualifier'];
  for (const r of activeRounds) {
    for (const j of JUDGES) {
      headers.push(`${r.name} - ${JUDGE_NAMES[j]}`);
    }
    headers.push(`${r.name} Combined`);
  }
  headers.push('Primary Total', 'Grand Finale Total');

  const top10Set = new Set(getEffectiveTop10(currentState));
  const lines = [headers.map(esc).join(',')];

  for (const couple of currentState.couples) {
    const grpLabel =
      couple.srNo <= 8 ? 'Below 45 (Fluorescent)' : couple.srNo <= 17 ? '46-54 (Red)' : '55+ (Blue)';
    const isTop10 = top10Set.has(couple.srNo);
    const displayName =
      couple.name || OFFICIAL_COUPLE_NAMES[couple.srNo] || `Couple #${couple.srNo}`;
    const row = [
      couple.srNo,
      displayName,
      grpLabel,
      isTop10 ? 'Top 10 Finalist' : 'Primary',
    ];
    let pTotal = 0;
    let fTotal = 0;
    for (const r of activeRounds) {
      let rSum = 0;
      for (const j of JUDGES) {
        const entry = currentState.judgeRounds[j]?.[r.id]?.[couple.srNo];
        if (entry?.isSubmitted && entry.submitted) {
          const val = r.criteria.reduce((s, k) => s + (entry.submitted[k] ?? 0), 0);
          rSum += val;
          row.push(`${val}`);
        } else {
          row.push('Pending');
        }
      }
      if (r.stage === 'primary') pTotal += rSum;
      else fTotal += rSum;
      row.push(rSum);
    }
    row.push(pTotal, fTotal);
    lines.push(row.map(esc).join(','));
  }
  return lines.join('\r\n');
}

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.csv': 'text/csv; charset=utf-8',
};

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(reqUrl.pathname);
  const token = req.headers['x-panel-token'];
  const authRole = verifyToken(typeof token === 'string' ? token : null);

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, couples: currentState.couples.length, version: currentState.version });
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    try {
      const { role, passcode } = await readJsonBody(req);
      if (!(role in PASSCODES)) return sendJson(res, 400, { ok: false, error: 'Invalid role' });
      if (passcode !== PASSCODES[role]) {
        return sendJson(res, 401, { ok: false, error: 'Incorrect lock password' });
      }
      return sendJson(res, 200, { ok: true, role, token: signToken(role) });
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: e.message });
    }
  }

  if (req.method === 'GET' && pathname === '/api/auth/check') {
    const requested = reqUrl.searchParams.get('role');
    const valid = authRole !== null && (authRole === requested || authRole === 'admin');
    return sendJson(res, 200, { valid, role: authRole });
  }

  if (req.method === 'GET' && pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    res.write(`event: state\ndata: ${JSON.stringify(getPublicStateSnapshot())}\n\n`);
    publicSseClients.add(res);
    const keepalive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepalive);
      }
    }, 20000);
    req.on('close', () => {
      clearInterval(keepalive);
      publicSseClients.delete(res);
    });
    return;
  }

  // Dedicated Authenticated SSE for 2-Device Rapid Fire Quiz Sync ONLY
  if (req.method === 'GET' && pathname === '/api/admin/rapid-fire-events') {
    const qTok = reqUrl.searchParams.get('token');
    const sseRole = verifyToken(qTok || (typeof token === 'string' ? token : null));
    if (sseRole !== 'admin') {
      return sendJson(res, 403, { error: 'Exclusive Admin token required' });
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    res.write(
      `event: rapidfire\ndata: ${JSON.stringify({
        ...rapidFireLive,
        serverNowMs: Date.now(),
      })}\n\n`
    );
    rapidFireSseClients.add(res);
    const keepalive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepalive);
      }
    }, 15000);
    req.on('close', () => {
      clearInterval(keepalive);
      rapidFireSseClients.delete(res);
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/admin/rapid-fire-state') {
    if (authRole !== 'admin') return sendJson(res, 403, { error: 'Admin required' });
    return sendJson(res, 200, { ...rapidFireLive, serverNowMs: Date.now() });
  }

  if (req.method === 'POST' && pathname === '/api/admin/rapid-fire-sync') {
    if (authRole !== 'admin') return sendJson(res, 403, { error: 'Admin required' });
    try {
      const patch = await readJsonBody(req);
      rapidFireLive = {
        ...rapidFireLive,
        ...patch,
        shuffleDraw: true,
        syncVersion: rapidFireLive.syncVersion + 1,
        serverNowMs: Date.now(),
      };
      broadcastRapidFireLive();
      return sendJson(res, 200, { ok: true, live: rapidFireLive });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  if (req.method === 'GET' && pathname === '/api/state') {
    return sendJson(res, 200, getAuthorizedState(authRole));
  }

  if (req.method === 'GET' && pathname === '/api/export.csv') {
    const qTok = reqUrl.searchParams.get('token');
    const exportRole = authRole === 'admin' ? 'admin' : verifyToken(qTok);
    if (exportRole !== 'admin') {
      return sendJson(res, 403, { error: 'Exclusive Admin authentication required for CSV export' });
    }
    const csv = generateCsvReport();
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="JSG_Pune_Mr_Mrs_Official_Scores.csv"',
      'Cache-Control': 'no-store',
    });
    res.end(csv);
    return;
  }

  // Judge Draft Update
  if (req.method === 'POST' && pathname === '/api/judge/draft') {
    try {
      const { judgeId, roundId, coupleNo, field, value } = await readJsonBody(req);
      if (authRole !== judgeId && authRole !== 'admin') {
        return sendJson(res, 403, { error: 'Unlock judge panel first' });
      }
      if (!JUDGES.includes(judgeId) || !(field in CRITERIA) || CRITERIA[field].roundId !== roundId) {
        return sendJson(res, 400, { error: 'Invalid judge, round, or field' });
      }
      const sr = Number(coupleNo);
      const access = checkCoupleRoundAccessServer(currentState, judgeId, roundId, sr);
      if (!access.allowed) {
        return sendJson(res, access.status || 409, { error: access.message });
      }
      const entry = ensureEntry(judgeId, roundId, sr);
      entry.draft[field] = snapTenTable(field, value);
      touchAndSave();
      return sendJson(res, 200, { ok: true, state: getAuthorizedState(authRole) });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  // Judge Explicit Submit
  if (req.method === 'POST' && pathname === '/api/judge/submit') {
    try {
      const { judgeId, roundId, coupleNo, values } = await readJsonBody(req);
      if (authRole !== judgeId && authRole !== 'admin') {
        return sendJson(res, 403, { error: 'Unlock judge panel first' });
      }
      const rMeta = ROUNDS_ORDER.find((r) => r.id === roundId);
      if (!JUDGES.includes(judgeId) || !rMeta) {
        return sendJson(res, 400, { error: 'Invalid judgeId or roundId' });
      }
      const sr = Number(coupleNo);
      const access = checkCoupleRoundAccessServer(currentState, judgeId, roundId, sr);
      if (!access.allowed) {
        return sendJson(res, access.status || 409, { error: access.message });
      }

      const entry = ensureEntry(judgeId, roundId, sr);
      const nextValues = {};
      for (const field of rMeta.criteria) {
        const raw = values && field in values ? values[field] : entry.draft[field] ?? 0;
        nextValues[field] = snapTenTable(field, raw);
        entry.draft[field] = nextValues[field];
      }

      // Match the Following special rule (ONLY for matchFollowing!):
      // Judges mark independently (Admin does NOT score); all 3 judges must match the exact same number to submit & publish!
      if (roundId === 'matchFollowing') {
        const val = nextValues.matchScore;
        entry.pendingMatchScore = val;

        const getJudgeCandidateVal = (j) => {
          if (j === judgeId) return val;
          const oe = currentState.judgeRounds[j]?.matchFollowing?.[sr];
          if (!oe) return null;
          if (oe.pendingMatchScore !== null && oe.pendingMatchScore !== undefined) {
            return oe.pendingMatchScore;
          }
          if (oe.isSubmitted && !oe.isEditing && oe.submitted) {
            return oe.submitted.matchScore ?? null;
          }
          return null;
        };

        const candidateVals = JUDGES.map((j) => getJudgeCandidateVal(j));
        const allEntered = candidateVals.every((v) => v !== null && v !== undefined);
        const allThreeMatch = allEntered && candidateVals.every((v) => v === val);

        if (allThreeMatch) {
          const nowIso = new Date().toISOString();
          for (const j of JUDGES) {
            const je = ensureEntry(j, 'matchFollowing', sr);
            const prevVal = je.isSubmitted && je.submitted ? je.submitted.matchScore ?? 0 : 0;
            if (je.isSubmitted && prevVal !== val) {
              appendAudit('Match 3/3 Matched', j, sr, 'matchFollowing', 'matchScore', prevVal, val);
            }
            je.draft = { matchScore: val };
            je.submitted = { matchScore: val };
            je.isSubmitted = true;
            je.isEditing = false;
            je.pendingMatchScore = null;
            je.submittedAt = nowIso;
          }
          currentState.quizRecords[`matchFollowing_${sr}`] = {
            coupleNo: sr,
            roundId: 'matchFollowing',
            questionsAttempted: 0,
            correctCount: 0,
            wrongCount: 0,
            skippedCount: 0,
            timedOutCount: 0,
            perJudgeDelta: val,
            combinedDelta: val * 3,
            syncedToJudges: true,
            updatedAt: nowIso,
          };
          touchAndSave();
          return sendJson(res, 200, {
            ok: true,
            consensusSynced: true,
            state: getAuthorizedState(authRole),
          });
        }

        // Not all 3 equal yet — keep unsubmitted if not previously published, and detect mismatch if 2+ entered different values
        if (!entry.isSubmitted) {
          entry.isSubmitted = false;
          entry.submitted = null;
        }
        const enteredNonNull = candidateVals.filter((v) => v !== null && v !== undefined);
        const hasMismatch = new Set(enteredNonNull).size > 1;
        touchAndSave();
        return sendJson(res, 200, {
          ok: true,
          consensusPending: !hasMismatch,
          matchMismatch: hasMismatch,
          state: getAuthorizedState(authRole),
        });
      }

      if (entry.isSubmitted && entry.submitted) {
        for (const field of rMeta.criteria) {
          const oldVal = entry.submitted[field] ?? 0;
          const newVal = nextValues[field];
          appendAudit(
            `Judge: ${JUDGE_NAMES[judgeId]}`,
            judgeId,
            sr,
            roundId,
            field,
            oldVal,
            newVal
          );
        }
      }

      entry.submitted = nextValues;
      entry.isSubmitted = true;
      entry.isEditing = false;
      entry.submittedAt = new Date().toISOString();
      touchAndSave();
      return sendJson(res, 200, { ok: true, state: getAuthorizedState(authRole) });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  // Judge Toggle Post-Submit Edit Mode
  if (req.method === 'POST' && pathname === '/api/judge/edit-mode') {
    try {
      const { judgeId, roundId, coupleNo, isEditing } = await readJsonBody(req);
      if (authRole !== judgeId && authRole !== 'admin') {
        return sendJson(res, 403, { error: 'Unlock judge panel first' });
      }
      const sr = Number(coupleNo);
      const entry = ensureEntry(judgeId, roundId, sr);
      if (!entry.isSubmitted) {
        return sendJson(res, 400, { error: 'Couple not yet submitted' });
      }
      entry.isEditing = Boolean(isEditing);
      if (!entry.isEditing) {
        entry.pendingMatchScore = null;
      }
      if (entry.submitted) {
        entry.draft = { ...entry.submitted };
      }
      touchAndSave();
      return sendJson(res, 200, { ok: true, state: getAuthorizedState(authRole) });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  // Exclusive Admin Stage & Quiz Routes
  if (req.method === 'POST' && pathname === '/api/stage/consume-question') {
    if (authRole !== 'admin') {
      return sendJson(res, 403, { error: 'Exclusive Admin authentication required for Stage & Quiz' });
    }
    try {
      const { questionId } = await readJsonBody(req);
      const qid = Number(questionId);
      if (!Number.isInteger(qid) || qid < 1 || qid > 120) {
        return sendJson(res, 400, { error: 'Invalid questionId' });
      }
      if (!currentState.usedQuizQuestionIds.includes(qid)) {
        currentState.usedQuizQuestionIds.push(qid);
        touchAndSave();
      }
      return sendJson(res, 200, { ok: true, state: getAuthorizedState(authRole) });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/stage/consume-gk-pair') {
    if (authRole !== 'admin') {
      return sendJson(res, 403, { error: 'Exclusive Admin authentication required for GK Quiz' });
    }
    try {
      const { pairNo } = await readJsonBody(req);
      const pn = Number(pairNo);
      if (!Number.isInteger(pn) || pn < 1 || pn > 26) {
        return sendJson(res, 400, { error: 'Invalid GK pairNo' });
      }
      if (!Array.isArray(currentState.usedGkPairNos)) currentState.usedGkPairNos = [];
      if (!currentState.usedGkPairNos.includes(pn)) {
        currentState.usedGkPairNos.push(pn);
        touchAndSave();
      }
      return sendJson(res, 200, { ok: true, state: getAuthorizedState(authRole) });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/stage/post-score') {
    if (authRole !== 'admin') {
      return sendJson(res, 403, { error: 'Exclusive Admin authentication required for Stage & Quiz' });
    }
    try {
      const { roundId, coupleNo, perJudgeScore, turnRecord, addUsedQuestionIds, addUsedGkPairNos } =
        await readJsonBody(req);
      if (!['gkQuiz', 'rapidFire'].includes(roundId)) {
        return sendJson(res, 400, {
          error:
            roundId === 'matchFollowing'
              ? 'Match the Following is scored ONLY by the 3 Judges (all 3 must submit the same score).'
              : 'Invalid stage scoring roundId',
        });
      }
      const rMeta = ROUNDS_ORDER.find((r) => r.id === roundId);
      const sr = Number(coupleNo);

      if (roundId === 'gkQuiz') {
        const alreadySubmitted =
          JUDGES.some((j) => Boolean(currentState.judgeRounds[j]?.gkQuiz?.[sr]?.isSubmitted)) ||
          Boolean(currentState.quizRecords?.[`gkQuiz_${sr}`]);
        if (alreadySubmitted) {
          return sendJson(res, 409, {
            error: `Couple #${sr} GK Quiz is already submitted and locked! Use Full Reset (Pool + GK Scores) with Admin password to clear GK.`,
          });
        }
      }

      for (const j of JUDGES) {
        const access = checkCoupleRoundAccessServer(currentState, j, roundId, sr);
        if (!access.allowed) {
          return sendJson(res, access.status || 409, { error: access.message });
        }
      }

      if (Array.isArray(addUsedQuestionIds)) {
        const set = new Set([...currentState.usedQuizQuestionIds, ...addUsedQuestionIds.map(Number)]);
        currentState.usedQuizQuestionIds = Array.from(set).filter((n) => n >= 1 && n <= 120);
      }

      if (Array.isArray(addUsedGkPairNos)) {
        const existing = Array.isArray(currentState.usedGkPairNos) ? currentState.usedGkPairNos : [];
        const set = new Set([...existing, ...addUsedGkPairNos.map(Number)]);
        currentState.usedGkPairNos = Array.from(set).filter((n) => n >= 1 && n <= 26);
      }

      const field = rMeta.criteria[0];
      const snappedVal = snapTenTable(field, perJudgeScore);

      for (const j of JUDGES) {
        const entry = ensureEntry(j, roundId, sr);
        if (entry.isSubmitted && entry.submitted) {
          const oldVal = entry.submitted[field] ?? 0;
          appendAudit('Stage Sync', j, sr, roundId, field, oldVal, snappedVal);
        }
        entry.draft = { [field]: snappedVal };
        entry.submitted = { [field]: snappedVal };
        entry.isSubmitted = true;
        entry.isEditing = false;
        entry.submittedAt = new Date().toISOString();
      }

      if (turnRecord) {
        currentState.quizRecords[`${roundId}_${sr}`] = {
          ...turnRecord,
          coupleNo: sr,
          roundId,
          syncedToJudges: true,
          updatedAt: new Date().toISOString(),
        };
      }

      touchAndSave();
      return sendJson(res, 200, { ok: true, state: getAuthorizedState(authRole) });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  // EXCLUSIVE ADMIN ROUTES (Reset Score REMOVED completely as requested)
  if (req.method === 'POST' && pathname.startsWith('/api/admin/')) {
    if (authRole !== 'admin') {
      return sendJson(res, 403, { error: 'Exclusive Admin authentication required' });
    }
    const action = pathname.slice('/api/admin/'.length);
    try {
      const body = await readJsonBody(req);

      if (action === 'silent-edit') {
        const { judgeId, roundId, coupleNo, values, markSubmitted } = body;
        const rMeta = ROUNDS_ORDER.find((r) => r.id === roundId);
        if (!JUDGES.includes(judgeId) || !rMeta) {
          return sendJson(res, 400, { error: 'Invalid judgeId or roundId' });
        }
        const sr = Number(coupleNo);
        const entry = ensureEntry(judgeId, roundId, sr);
        const nextValues = {};
        for (const field of rMeta.criteria) {
          const raw =
            values && field in values
              ? values[field]
              : entry.submitted?.[field] ?? entry.draft[field] ?? 0;
          const snapped = snapTenTable(field, raw);
          nextValues[field] = snapped;
          const prevVal = entry.isSubmitted && entry.submitted ? entry.submitted[field] ?? 0 : 0;
          if (entry.isSubmitted || snapped !== 0) {
            appendAudit('Admin (Silent Edit)', judgeId, sr, roundId, field, prevVal, snapped);
          }
          entry.draft[field] = snapped;
        }
        if (markSubmitted !== false) {
          entry.submitted = nextValues;
          entry.isSubmitted = true;
          entry.isEditing = false;
          entry.pendingMatchScore = null;
          entry.submittedAt = new Date().toISOString();
          if (roundId === 'matchFollowing') {
            const mVals = JUDGES.map((j) =>
              currentState.judgeRounds[j]?.matchFollowing?.[sr]?.isSubmitted
                ? currentState.judgeRounds[j]?.matchFollowing?.[sr]?.submitted?.matchScore ?? null
                : null
            );
            if (mVals.every((v) => v !== null) && new Set(mVals).size === 1) {
              const matchedScore = mVals[0];
              currentState.quizRecords[`matchFollowing_${sr}`] = {
                coupleNo: sr,
                roundId: 'matchFollowing',
                questionsAttempted: 0,
                correctCount: 0,
                wrongCount: 0,
                skippedCount: 0,
                timedOutCount: 0,
                perJudgeDelta: matchedScore,
                combinedDelta: matchedScore * 3,
                syncedToJudges: true,
                updatedAt: new Date().toISOString(),
              };
            }
          }
        }
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'submit-pending-zero') {
        const { roundId } = body;
        const rMeta = ROUNDS_ORDER.find((r) => r.id === roundId);
        if (!rMeta) return sendJson(res, 400, { error: 'Invalid roundId' });
        if (roundId === 'matchFollowing') {
          return sendJson(res, 400, {
            error: 'Match the Following cannot be bulk-submitted — all 3 judges must match scores individually.',
          });
        }
        const eligible = getEligibleCoupleNos(currentState, roundId);
        for (const j of JUDGES) {
          for (const sr of eligible) {
            const entry = ensureEntry(j, roundId, sr);
            if (!entry.isSubmitted) {
              const submitted = {};
              for (const field of rMeta.criteria) {
                submitted[field] = snapTenTable(field, entry.draft[field] ?? 0);
                entry.draft[field] = submitted[field];
              }
              entry.submitted = submitted;
              entry.isSubmitted = true;
              entry.isEditing = false;
              entry.submittedAt = new Date().toISOString();
            }
          }
        }
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'round-status') {
        const { roundId, status, setAllPrimaryLive, setExclusiveLive } = body;
        if (setAllPrimaryLive) {
          for (const r of ROUNDS_ORDER) {
            if (r.stage === 'primary') currentState.roundStatuses[r.id] = 'live';
          }
          touchAndSave();
          return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
        }
        const activeRounds = ROUNDS_ORDER.filter(
          (r) => !r.optional || currentState.surpriseElementEnabled
        );
        if (!ROUNDS_ORDER.some((r) => r.id === roundId) || !VALID_STATUSES.includes(status)) {
          return sendJson(res, 400, { error: 'Invalid roundId or status' });
        }
        if (setExclusiveLive && status === 'live') {
          const targetIdx = activeRounds.findIndex((r) => r.id === roundId);
          activeRounds.forEach((r, idx) => {
            currentState.roundStatuses[r.id] =
              idx < targetIdx ? 'completed' : idx === targetIdx ? 'live' : 'upcoming';
          });
        } else {
          currentState.roundStatuses[roundId] = status;
        }
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'audience-table-mode') {
        const mode = body.mode === 'finale' ? 'finale' : 'primary';
        currentState.audienceTableMode = mode;
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'surprise-toggle') {
        const en = Boolean(body.enabled);
        currentState.surpriseElementEnabled = en;
        currentState.enabledRounds.surpriseElement = en;
        if (!en) {
          currentState.roundStatuses.surpriseElement = 'upcoming';
        }
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'round-enable') {
        const { roundId, enabled } = body;
        if (!ROUNDS_ORDER.some((r) => r.id === roundId)) {
          return sendJson(res, 400, { error: 'Invalid roundId' });
        }
        if (ALWAYS_OPEN_ROUNDS.includes(roundId)) {
          currentState.enabledRounds[roundId] = true;
          touchAndSave();
          return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
        }
        const en = Boolean(enabled);
        currentState.enabledRounds[roundId] = en;
        if (roundId === 'surpriseElement') {
          currentState.surpriseElementEnabled = en;
          if (!en) currentState.roundStatuses.surpriseElement = 'upcoming';
        }
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'round-unlock') {
        if ('allRoundsUnlocked' in body) {
          currentState.allRoundsUnlocked = Boolean(body.allRoundsUnlocked);
          if (!currentState.allRoundsUnlocked && body.clearIndividual) {
            for (const r of ROUNDS_ORDER) currentState.unlockedRounds[r.id] = false;
          }
          touchAndSave();
          return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
        }
        const { roundId, unlocked } = body;
        if (!ROUNDS_ORDER.some((r) => r.id === roundId)) {
          return sendJson(res, 400, { error: 'Invalid roundId' });
        }
        currentState.unlockedRounds[roundId] = Boolean(unlocked);
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'top10') {
        if (body.mode === 'auto') {
          currentState.top10Locked = false;
          currentState.top10CoupleNos = getEffectiveTop10(currentState);
          if (body.lock === true) currentState.top10Locked = true;
        } else if (Array.isArray(body.coupleNos)) {
          const valid = body.coupleNos
            .map(Number)
            .filter((n) => currentState.couples.some((c) => c.srNo === n))
            .slice(0, 10);
          currentState.top10CoupleNos = valid;
          currentState.top10Locked = Boolean(body.lock ?? true);
        }
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'reset-pool') {
        currentState.usedQuizQuestionIds = [];
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'reset-gk-pool') {
        currentState.usedGkPairNos = [];
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'reset-gk-full') {
        if (String(body?.passcode || '') !== PASSCODES.admin) {
          return sendJson(res, 403, {
            error: 'Incorrect Admin Password! GK Quiz scores and pool were NOT reset.',
          });
        }
        currentState.usedGkPairNos = [];
        for (const j of JUDGES) {
          currentState.judgeRounds[j] = currentState.judgeRounds[j] || {};
          currentState.judgeRounds[j].gkQuiz = {};
          for (const c of currentState.couples) {
            currentState.judgeRounds[j].gkQuiz[c.srNo] = createEmptyEntry('gkQuiz');
          }
        }
        if (currentState.quizRecords && typeof currentState.quizRecords === 'object') {
          for (const key of Object.keys(currentState.quizRecords)) {
            if (key.startsWith('gkQuiz_')) {
              delete currentState.quizRecords[key];
            }
          }
        }
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'reset-rapid-full') {
        if (String(body?.passcode || '') !== PASSCODES.admin) {
          return sendJson(res, 403, {
            error: 'Incorrect Admin Password! Rapid Fire scores and pool were NOT reset.',
          });
        }
        currentState.usedQuizQuestionIds = [];
        for (const j of JUDGES) {
          currentState.judgeRounds[j] = currentState.judgeRounds[j] || {};
          currentState.judgeRounds[j].rapidFire = {};
          for (const c of currentState.couples) {
            currentState.judgeRounds[j].rapidFire[c.srNo] = createEmptyEntry('rapidFire');
          }
        }
        if (currentState.quizRecords && typeof currentState.quizRecords === 'object') {
          for (const key of Object.keys(currentState.quizRecords)) {
            if (key.startsWith('rapidFire_')) {
              delete currentState.quizRecords[key];
            }
          }
        }
        rapidFireLive = {
          syncVersion: rapidFireLive.syncVersion + 1,
          serverNowMs: Date.now(),
          originClientId: 'server-rapid-reset',
          selectedCoupleNo: getEffectiveTop10(currentState)[0] ?? 1,
          roundPhase: 'idle',
          finishReason: null,
          turnRemainingMs: 120_000,
          qRemainingMs: 30_000,
          currentQuestionId: null,
          answeredCurrent: false,
          selectedOptionIdx: null,
          timedOutCurrent: false,
          turnEntries: [],
          turnSubmitted: false,
          videoCorner: rapidFireLive.videoCorner || 'right',
          shuffleDraw: true,
          scrollPercent: 0,
          lastActionLabel: 'Full Reset Rapid Fire (Pool + Scores)',
          lastActionAtMs: Date.now(),
        };
        touchAndSave();
        broadcastRapidFireLive();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'hide-ranks') {
        currentState.hideRanksOnViewer = Boolean(body.hideRanksOnViewer);
        touchAndSave();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      if (action === 'couple') {
        if (body.op === 'rename') {
          const c = currentState.couples.find((x) => x.srNo === Number(body.srNo));
          if (!c) return sendJson(res, 404, { error: 'Couple not found' });
          c.name = String(body.name || '').slice(0, 60);
          touchAndSave();
          return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
        }
        return sendJson(res, 400, { error: 'Invalid couple op' });
      }

      if (action === 'reset-all-scores') {
        if (body?.confirmStep1 !== true || body?.confirmStep2 !== true) {
          return sendJson(res, 400, {
            error: 'Both confirmations (1/2 and 2/2) are required before resetting the website.',
          });
        }
        if (String(body?.passcode || '') !== PASSCODES.admin) {
          return sendJson(res, 403, {
            error: 'Incorrect Exclusive Admin Password! Website scores were NOT reset.',
          });
        }
        const prevVersion = Number(currentState.version || 1);
        currentState = createInitialState();
        currentState.version = prevVersion;
        rapidFireLive = {
          syncVersion: rapidFireLive.syncVersion + 1,
          serverNowMs: Date.now(),
          originClientId: 'server-reset',
          selectedCoupleNo: 1,
          roundPhase: 'idle',
          finishReason: null,
          turnRemainingMs: 120_000,
          qRemainingMs: 30_000,
          currentQuestionId: null,
          answeredCurrent: false,
          selectedOptionIdx: null,
          timedOutCurrent: false,
          turnEntries: [],
          turnSubmitted: false,
          videoCorner: 'right',
          shuffleDraw: true,
          scrollPercent: 0,
          lastActionLabel: '💀 Website Reset Brand New',
          lastActionAtMs: Date.now(),
        };
        touchAndSave();
        broadcastRapidFireLive();
        return sendJson(res, 200, { ok: true, state: getAuthorizedState('admin') });
      }

      return sendJson(res, 400, { error: 'Unknown admin endpoint' });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  if (req.method === 'GET' && pathname.startsWith('/media/')) {
    const safeName = path.basename(pathname.slice('/media/'.length));
    const mp4Path = path.join(MEDIA_DIR, safeName);
    const ext = path.extname(safeName).toLowerCase();
    return streamRangeFile(req, res, mp4Path, MIME_MAP[ext] || 'application/octet-stream');
  }

  const relPath = pathname === '/' ? '/index.html' : pathname;
  let candidate = path.join(DIST_DIR, relPath);
  if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
    const pubCandidate = path.join(PUBLIC_DIR, relPath);
    if (fs.existsSync(pubCandidate) && !fs.statSync(pubCandidate).isDirectory()) {
      candidate = pubCandidate;
    } else if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
      candidate = path.join(DIST_DIR, 'index.html');
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Frontend build missing');
      return;
    }
  }

  const ext = path.extname(candidate).toLowerCase();
  if (ext === '.html') {
    const rawProto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`).split(',')[0].trim();
    const proto = rawProto === 'https' || rawHost.includes('onrender.com') ? 'https' : 'http';
    const origin = `${proto}://${rawHost}`;
    const ogImgUrl = `${origin}/images/og-preview.jpg`;
    let html = fs.readFileSync(candidate, 'utf-8');
    html = html
      .replaceAll('content="/images/og-preview.jpg"', `content="${ogImgUrl}"`)
      .replace('content="/"', `content="${origin}/"`);
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(html);
    return;
  }
  const stat = fs.statSync(candidate);
  res.writeHead(200, {
    'Content-Type': MIME_MAP[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'public, max-age=3600',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(candidate).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`JSG Event Live Sync Server v3 running on http://localhost:${PORT} (23 couples, 3+4+3 Toppers)`);
});
