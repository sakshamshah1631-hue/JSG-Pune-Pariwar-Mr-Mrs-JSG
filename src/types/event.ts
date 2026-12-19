export type JudgeId = 'mansvi' | 'kamlesh' | 'manesh';

export type RoundId =
  | 'rampWalk'
  | 'introduction'
  | 'gkQuiz'
  | 'hunarTalent'
  | 'coupleGames'
  | 'matchFollowing'
  | 'danceChance'
  | 'rapidFire'
  | 'surpriseElement';

export type StageKind = 'primary' | 'finale';

export type RoundStatus = 'completed' | 'live' | 'upcoming';

export type ScoreField =
  | 'style'
  | 'walk'
  | 'dressing'
  | 'confidence'
  | 'intro'
  | 'gkQuiz'
  | 'talent'
  | 'games'
  | 'matchScore'
  | 'danceScore'
  | 'rapidScore'
  | 'surpriseScore';

export interface RoundSubmissionEntry {
  draft: Partial<Record<ScoreField, number>>;
  submitted: Partial<Record<ScoreField, number>> | null;
  isSubmitted: boolean;
  isEditing: boolean;
  submittedAt: string | null;
  pendingMatchScore?: number | null;
  hasPendingMatch?: boolean;
}

export interface CoupleInfo {
  srNo: number;
  name: string;
}

export interface AudienceCoupleBoardRow {
  srNo: number;
  name: string;
  ageGroupIndex: 1 | 2 | 3;
  isTop10Finalist: boolean;
  primaryRoundTotals: Record<
    'rampWalk' | 'introduction' | 'gkQuiz' | 'hunarTalent' | 'coupleGames',
    number | null
  >;
  primaryTotal: number;
  hasAnyPrimarySubmitted: boolean;
  finaleRoundTotals: Record<
    'matchFollowing' | 'danceChance' | 'rapidFire' | 'surpriseElement',
    number | null
  >;
  finaleTotal: number;
  hasAnyFinaleSubmitted: boolean;
}

export interface RapidFireTurnEntry {
  questionId: number;
  selectedIdx: number | null;
  outcome: 'correct' | 'wrong' | 'skipped' | 'timeout';
  deltaPerJudge: number;
}

export interface RapidFireLiveState {
  syncVersion: number;
  serverNowMs: number;
  originClientId: string;
  selectedCoupleNo: number;
  roundPhase: 'idle' | 'active' | 'paused' | 'finished';
  finishReason: 'max10' | 'time2min' | 'poolExhausted' | null;
  turnRemainingMs: number;
  qRemainingMs: number;
  currentQuestionId: number | null;
  answeredCurrent: boolean;
  selectedOptionIdx: number | null;
  timedOutCurrent: boolean;
  turnEntries: RapidFireTurnEntry[];
  turnSubmitted?: boolean;
  videoCorner: 'right' | 'left';
  shuffleDraw: boolean;
  scrollPercent: number;
  lastActionLabel: string | null;
  lastActionAtMs: number;
}

export interface QuizTurnRecord {
  coupleNo: number;
  roundId: 'rapidFire' | 'matchFollowing' | 'gkQuiz';
  questionsAttempted: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  timedOutCount: number;
  perJudgeDelta: number;
  combinedDelta: number;
  syncedToJudges: boolean;
  updatedAt: string;
}

export interface EditHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  judgeId: JudgeId;
  judgeName: string;
  coupleNo: number;
  roundId: RoundId;
  roundName: string;
  field: ScoreField;
  fieldLabel: string;
  oldValue: number;
  newValue: number;
}

export interface EventState {
  schemaVersion: 3;
  version: number;
  updatedAt: string;
  eventTitle: string;
  subtitle: string;
  couples: CoupleInfo[];
  // Strictly empty/omitted for public audience clients so judge scores remain private!
  judgeRounds?: Record<JudgeId, Record<RoundId, Record<number, RoundSubmissionEntry>>>;
  // Pre-aggregated audience-safe board (contains ZERO per-judge breakdown!)
  audienceBoard: AudienceCoupleBoardRow[];
  audienceTableMode: 'primary' | 'finale';
  roundStatuses: Record<RoundId, RoundStatus>;
  enabledRounds: Record<RoundId, boolean>;
  unlockedRounds: Record<RoundId, boolean>;
  allRoundsUnlocked: boolean;
  surpriseElementEnabled: boolean;
  top10CoupleNos: number[];
  top10Locked: boolean;
  hideRanksOnViewer: boolean;
  usedQuizQuestionIds: number[];
  usedGkPairNos: number[];
  quizRecords: Record<string, QuizTurnRecord>;
  editHistory?: EditHistoryEntry[];
}

export type ActivePanel = 'viewer' | 'mansvi' | 'kamlesh' | 'manesh' | 'admin';
