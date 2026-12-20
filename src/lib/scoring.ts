import {
  AGE_GROUPS,
  CRITERIA_BY_KEY,
  JUDGES,
  OFFICIAL_COUPLE_NAMES,
  PRIMARY_ROUND_IDS,
  ROUNDS,
  getActiveOrderedRounds,
} from '../data/eventConfig';
import {
  AudienceCoupleBoardRow,
  CoupleInfo,
  EventState,
  JudgeId,
  RoundId,
  RoundSubmissionEntry,
  ScoreField,
} from '../types/event';

export const COMBO_ROUND_IDS: RoundId[] = ['rampWalk', 'introduction', 'gkQuiz'];
export const ALWAYS_OPEN_ROUNDS: RoundId[] = ['gkQuiz', 'rapidFire'];

export function isRoundEnabled(state: EventState, roundId: RoundId): boolean {
  if (ALWAYS_OPEN_ROUNDS.includes(roundId)) return true;
  if (roundId === 'surpriseElement' && !state.surpriseElementEnabled) return false;
  return state.enabledRounds ? state.enabledRounds[roundId] !== false : true;
}

export function isRoundUnlockedOverride(state: EventState, roundId: RoundId): boolean {
  if (ALWAYS_OPEN_ROUNDS.includes(roundId)) return true;
  return Boolean(state.allRoundsUnlocked || state.unlockedRounds?.[roundId]);
}

export function snapToTenTable(field: ScoreField, raw: number): number {
  const crit = CRITERIA_BY_KEY[field];
  if (!Number.isFinite(raw)) return 0;
  const step = crit.step || 10;
  const rounded = Math.round(raw / step) * step;
  const clamped = Math.max(crit.min, Math.min(crit.max, rounded));
  return clamped === 0 ? 0 : clamped;
}

export function createEmptyEntry(roundId: RoundId): RoundSubmissionEntry {
  const round = ROUNDS.find((r) => r.id === roundId);
  const draft: Partial<Record<ScoreField, number>> = {};
  round?.criteria.forEach((c) => {
    draft[c.key] = 0;
  });
  return {
    draft,
    submitted: null,
    isSubmitted: false,
    isEditing: false,
    submittedAt: null,
  };
}

export function getEntry(
  state: EventState,
  judgeId: JudgeId,
  roundId: RoundId,
  coupleNo: number
): RoundSubmissionEntry {
  return state.judgeRounds?.[judgeId]?.[roundId]?.[coupleNo] ?? createEmptyEntry(roundId);
}

/** Strictly reads ONLY submitted score (`null` while pending!) */
export function getSubmittedRoundScore(
  state: EventState,
  judgeId: JudgeId,
  roundId: RoundId,
  coupleNo: number
): number | null {
  const entry = getEntry(state, judgeId, roundId, coupleNo);
  if (!entry.isSubmitted || !entry.submitted) return null;
  const round = ROUNDS.find((r) => r.id === roundId);
  if (!round) return 0;
  return round.criteria.reduce((sum, crit) => sum + (entry.submitted?.[crit.key] ?? 0), 0);
}

export function getDraftRoundScore(entry: RoundSubmissionEntry, roundId: RoundId): number {
  const round = ROUNDS.find((r) => r.id === roundId);
  if (!round) return 0;
  return round.criteria.reduce((sum, crit) => sum + (entry.draft?.[crit.key] ?? 0), 0);
}

export function getCoupleGroupIndex(srNo: number): 1 | 2 | 3 {
  if (srNo <= 8) return 1;
  if (srNo <= 17) return 2;
  return 3;
}

/**
 * Selects exact Top 10 Grand Finale Toppers balanced across 3 Age Groups:
 * - 1 to 8 (Below 45, Fluorescent): Top 3
 * - 9 to 17 (46 to 54, Red): Top 4
 * - 18 to 23 (55+, Blue): Top 3
 */
export function getEffectiveTop10CoupleNos(state: EventState): number[] {
  if (state.top10Locked && Array.isArray(state.top10CoupleNos) && state.top10CoupleNos.length > 0) {
    return state.top10CoupleNos;
  }

  // Use audienceBoard totals if judgeRounds was omitted (unauthenticated public view)
  const primaryScoreOf = (srNo: number): { total: number; submittedCount: number } => {
    if (state.judgeRounds) {
      let total = 0;
      let submittedCount = 0;
      for (const rId of PRIMARY_ROUND_IDS) {
        if (!isRoundEnabled(state, rId)) continue;
        for (const j of JUDGES) {
          const val = getSubmittedRoundScore(state, j.id, rId, srNo);
          if (val !== null) {
            total += val;
            submittedCount += 1;
          }
        }
      }
      return { total, submittedCount };
    }
    const row = state.audienceBoard?.find((b) => b.srNo === srNo);
    return { total: row?.primaryTotal ?? 0, submittedCount: row?.hasAnyPrimarySubmitted ? 1 : 0 };
  };

  const selected: number[] = [];
  for (const grp of AGE_GROUPS) {
    const candidates = state.couples
      .filter((c) => c.srNo >= grp.min && c.srNo <= grp.max)
      .map((c) => ({ srNo: c.srNo, ...primaryScoreOf(c.srNo) }));
    candidates.sort(
      (a, b) => b.total - a.total || b.submittedCount - a.submittedCount || a.srNo - b.srNo
    );
    selected.push(...candidates.slice(0, grp.topperQuota).map((x) => x.srNo));
  }
  return selected;
}

export function getEligibleCouplesForRound(state: EventState, roundId: RoundId): CoupleInfo[] {
  const round = ROUNDS.find((r) => r.id === roundId);
  if (!round || round.stage === 'primary') {
    return state.couples;
  }
  const topSet = new Set(getEffectiveTop10CoupleNos(state));
  return state.couples.filter((c) => topSet.has(c.srNo));
}

export interface PendingJudgeDetail {
  judgeId: JudgeId;
  judgeName: string;
  submittedCount: number;
  requiredCount: number;
  pendingCoupleNos: number[];
}

export interface RoundGateCheck {
  allowed: boolean;
  blockingRoundId: RoundId | null;
  blockingRoundName: string | null;
  pendingByJudge: PendingJudgeDetail[];
}

export function checkRoundUnlockGate(state: EventState, targetRoundId: RoundId): RoundGateCheck {
  if (!state.judgeRounds || isRoundUnlockedOverride(state, targetRoundId)) {
    return { allowed: true, blockingRoundId: null, blockingRoundName: null, pendingByJudge: [] };
  }
  const ordered = getActiveOrderedRounds(state.surpriseElementEnabled, state.enabledRounds);
  const targetPos = ordered.findIndex((r) => r.id === targetRoundId);
  if (targetPos <= 0 || COMBO_ROUND_IDS.includes(targetRoundId)) {
    return { allowed: true, blockingRoundId: null, blockingRoundName: null, pendingByJudge: [] };
  }

  for (let i = 0; i < targetPos; i++) {
    const prevRound = ordered[i];
    if (ALWAYS_OPEN_ROUNDS.includes(prevRound.id)) continue;
    const eligibleCouples = getEligibleCouplesForRound(state, prevRound.id);
    const pendingByJudge: PendingJudgeDetail[] = [];

    for (const judge of JUDGES) {
      const pendingNos: number[] = [];
      for (const c of eligibleCouples) {
        const entry = getEntry(state, judge.id, prevRound.id, c.srNo);
        if (!entry.isSubmitted) pendingNos.push(c.srNo);
      }
      if (pendingNos.length > 0) {
        pendingByJudge.push({
          judgeId: judge.id,
          judgeName: judge.name,
          submittedCount: eligibleCouples.length - pendingNos.length,
          requiredCount: eligibleCouples.length,
          pendingCoupleNos: pendingNos,
        });
      }
    }

    if (pendingByJudge.length > 0) {
      return {
        allowed: false,
        blockingRoundId: prevRound.id,
        blockingRoundName: prevRound.name,
        pendingByJudge,
      };
    }
  }

  return { allowed: true, blockingRoundId: null, blockingRoundName: null, pendingByJudge: [] };
}

export interface CoupleRoundAccessCheck {
  allowed: boolean;
  reasonType:
    | 'roundDisabled'
    | 'roundGate'
    | 'selfPreviousCouple'
    | 'crossJudgeCouple'
    | 'previousRoundInCombo'
    | null;
  message: string;
}

export function checkCoupleRoundAccess(
  state: EventState,
  judgeId: JudgeId,
  roundId: RoundId,
  coupleNo: number
): CoupleRoundAccessCheck {
  if (!isRoundEnabled(state, roundId)) {
    const rName = ROUNDS.find((r) => r.id === roundId)?.name ?? roundId;
    return {
      allowed: false,
      reasonType: 'roundDisabled',
      message: `${rName} is currently disabled by Exclusive Admin Panel.`,
    };
  }

  const unlockedByAdmin = isRoundUnlockedOverride(state, roundId);
  const macro = checkRoundUnlockGate(state, roundId);
  if (!macro.allowed) {
    const names = macro.pendingByJudge.map((p) => p.judgeName.split(' ')[0]).join(', ');
    return {
      allowed: false,
      reasonType: 'roundGate',
      message: `Round locked until ${macro.blockingRoundName} is submitted by all judges (${names}).`,
    };
  }

  if (unlockedByAdmin || roundId === 'danceChance') {
    return { allowed: true, reasonType: null, message: '' };
  }

  const eligible = getEligibleCouplesForRound(state, roundId);
  const couplePos = eligible.findIndex((c) => c.srNo === coupleNo);
  const isCombo = COMBO_ROUND_IDS.includes(roundId);
  const activeComboRounds = COMBO_ROUND_IDS.filter(
    (rId) => !ALWAYS_OPEN_ROUNDS.includes(rId) && isRoundEnabled(state, rId)
  );
  const roundsForPrevCouple: RoundId[] = isCombo
    ? activeComboRounds.length > 0
      ? activeComboRounds
      : [roundId]
    : [roundId];

  if (couplePos > 0) {
    // 1. Check SELF first -> "Submit one first!"
    for (let idx = 0; idx < couplePos; idx++) {
      const prevSr = eligible[idx].srNo;
      for (const reqRound of roundsForPrevCouple) {
        if (!getEntry(state, judgeId, reqRound, prevSr).isSubmitted) {
          const prevLabel = prevSr === 1 ? 'one' : `#${prevSr}`;
          const rName = ROUNDS.find((r) => r.id === reqRound)?.shortName ?? reqRound;
          return {
            allowed: false,
            reasonType: 'selfPreviousCouple',
            message: `Submit ${prevLabel} first! (Couple #${prevSr} • ${rName} must be submitted before #${coupleNo}.)`,
          };
        }
      }
    }

    // 2. Check OTHER JUDGES -> lock upcoming couples until ALL 3 judges submitted prior couple!
    if (state.judgeRounds) {
      for (let idx = 0; idx < couplePos; idx++) {
        const prevSr = eligible[idx].srNo;
        const missingJudges = new Set<string>();
        for (const j of JUDGES) {
          // Only inspect other judges if we have their state (admin or public submitted states preserved)
          for (const reqRound of roundsForPrevCouple) {
            if (!getEntry(state, j.id, reqRound, prevSr).isSubmitted) {
              missingJudges.add(j.shortName);
            }
          }
        }
        if (missingJudges.size > 0) {
          return {
            allowed: false,
            reasonType: 'crossJudgeCouple',
            message: `Upcoming Couple #${coupleNo} is locked until all judges submit Couple #${prevSr} (Pending: ${Array.from(
              missingJudges
            ).join(', ')}).`,
          };
        }
      }
    }
  }

  // Within Combo Block (R1 -> R2 -> R3 for THIS couple #c)
  if (isCombo) {
    const comboPos = activeComboRounds.indexOf(roundId);
    for (let k = 0; k < comboPos; k++) {
      const earlierRoundId = activeComboRounds[k];
      const earlierRoundName = ROUNDS.find((r) => r.id === earlierRoundId)?.name ?? earlierRoundId;
      if (!getEntry(state, judgeId, earlierRoundId, coupleNo).isSubmitted) {
        return {
          allowed: false,
          reasonType: 'previousRoundInCombo',
          message: `Submit ${earlierRoundName} for Couple #${coupleNo} first!`,
        };
      }
      if (state.judgeRounds) {
        const pendingOtherJudges = JUDGES.filter(
          (j) => !getEntry(state, j.id, earlierRoundId, coupleNo).isSubmitted
        ).map((j) => j.shortName);
        if (pendingOtherJudges.length > 0) {
          return {
            allowed: false,
            reasonType: 'previousRoundInCombo',
            message: `Locked: Waiting for ${pendingOtherJudges.join(', ')} to submit ${earlierRoundName} for Couple #${coupleNo}.`,
          };
        }
      }
    }
  }

  return { allowed: true, reasonType: null, message: '' };
}

export interface PrimaryRankedRow extends AudienceCoupleBoardRow {
  primaryRank: number;
}

export interface FinaleCategoryRow extends AudienceCoupleBoardRow {
  categoryRank: number;
  awardLabel: 'WINNER' | 'RUNNER-UP' | null;
}

export function getPrimaryTableRows(state: EventState): PrimaryRankedRow[] {
  const board = state.audienceBoard || [];
  const sorted = [...board].sort(
    (a, b) => b.primaryTotal - a.primaryTotal || a.srNo - b.srNo
  );
  const rankMap = new Map<number, number>();
  let r = 0;
  let prev: number | null = null;
  sorted.forEach((row) => {
    if (!row.hasAnyPrimarySubmitted) {
      rankMap.set(row.srNo, 0);
      return;
    }
    if (prev === null || row.primaryTotal < prev) {
      r += 1;
      prev = row.primaryTotal;
    }
    rankMap.set(row.srNo, r);
  });

  return board.map((row) => ({
    ...row,
    primaryRank: rankMap.get(row.srNo) ?? 0,
  }));
}

export function getFinaleCoupleDisplayName(srNo: number, customName?: string): string {
  const clean = customName?.trim();
  if (clean) return clean;
  return OFFICIAL_COUPLE_NAMES[srNo] || `Couple Serial #${srNo}`;
}

/**
 * Returns ONLY the 10 Grand Finale Finalists grouped cleanly with category ranks
 * so each of the 3 age categories crowns 1 Winner + 1 Runner-Up exclusively on Grand Finale points!
 * Default order keeps couples strictly serial-number-wise (a.srNo - b.srNo) inside each category.
 */
export function getExclusiveFinaleCategoryRows(
  state: EventState,
  sortByScore = false
): FinaleCategoryRow[] {
  const board = state.audienceBoard || [];
  const finalists = board.filter((row) => row.isTop10Finalist);
  const result: FinaleCategoryRow[] = [];

  for (const grp of AGE_GROUPS) {
    const grpFinalists = finalists.filter((f) => f.ageGroupIndex === grp.id);
    // Rank strictly among submitted finalists so an unsubmitted 0 never beats a negative Finale score!
    const submittedSorted = grpFinalists
      .filter((f) => f.hasAnyFinaleSubmitted)
      .sort((a, b) => b.finaleTotal - a.finaleTotal || a.srNo - b.srNo);

    const rankBySr = new Map<number, { rank: number; awardLabel: 'WINNER' | 'RUNNER-UP' | null }>();
    let rank = 0;
    let prevScore: number | null = null;
    submittedSorted.forEach((row, idx) => {
      if (prevScore === null || row.finaleTotal < prevScore) {
        rank = idx + 1;
        prevScore = row.finaleTotal;
      }
      const awardLabel = rank === 1 ? 'WINNER' : rank === 2 ? 'RUNNER-UP' : null;
      rankBySr.set(row.srNo, { rank, awardLabel });
    });

    const unsubmittedSorted = grpFinalists
      .filter((f) => !f.hasAnyFinaleSubmitted)
      .sort((a, b) => a.srNo - b.srNo);

    const ordered = sortByScore
      ? [...submittedSorted, ...unsubmittedSorted]
      : [...grpFinalists].sort((a, b) => a.srNo - b.srNo);

    ordered.forEach((row) => {
      const info = rankBySr.get(row.srNo);
      result.push({
        ...row,
        categoryRank: info ? info.rank : 0,
        awardLabel: info ? info.awardLabel : null,
      });
    });
  }

  return result;
}

export function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getCoupleBatchStyle(srNo: number): {
  groupIndex: 1 | 2 | 3;
  batchLabel: string;
  pillClass: string;
  cardBorderClass: string;
  rowAccentClass: string;
} {
  if (srNo <= 8) {
    return {
      groupIndex: 1,
      batchLabel: 'Below 45 • Fluorescent (1–8)',
      pillClass:
        'bg-[#CCFF00]/20 text-[#D9FF33] border-[#CCFF00] shadow-[0_0_12px_rgba(204,255,0,0.3)]',
      cardBorderClass: 'border-[#CCFF00]/60',
      rowAccentClass: 'border-l-4 border-l-[#CCFF00]',
    };
  }
  if (srNo <= 17) {
    return {
      groupIndex: 2,
      batchLabel: '46 to 54 • Red (9–17)',
      pillClass:
        'bg-red-600/25 text-red-300 border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.28)]',
      cardBorderClass: 'border-red-500/60',
      rowAccentClass: 'border-l-4 border-l-red-500',
    };
  }
  return {
    groupIndex: 3,
    batchLabel: '55 & Above • Blue (18–23)',
    pillClass:
      'bg-blue-600/25 text-blue-300 border-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.28)]',
    cardBorderClass: 'border-blue-400/60',
    rowAccentClass: 'border-l-4 border-l-blue-500',
  };
}
