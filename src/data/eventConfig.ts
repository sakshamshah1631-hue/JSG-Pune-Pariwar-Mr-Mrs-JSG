import { JudgeId, RoundId, ScoreField, StageKind } from '../types/event';

export interface JudgeMeta {
  id: JudgeId;
  name: string;
  shortName: string;
  seatLabel: string;
  accentHex: string;
  badgeBgClass: string;
  borderClass: string;
}

export interface CriterionMeta {
  key: ScoreField;
  label: string;
  min: number;
  max: number;
  step: 10 | 50;
  allowNegative?: boolean;
  roundId: RoundId;
}

export interface RoundMeta {
  id: RoundId;
  stage: StageKind;
  numberLabel: string;
  orderIndex: number;
  name: string;
  shortName: string;
  maxPerJudge: number;
  maxCombined: number;
  allowsNegative?: boolean;
  optionalSurprise?: boolean;
  stageControlledNote?: string;
  description: string;
  criteria: CriterionMeta[];
}

export const JUDGES: JudgeMeta[] = [
  {
    id: 'mansvi',
    name: 'Mansvi Kucheria',
    shortName: 'Mansvi',
    seatLabel: 'Judge 1',
    accentHex: '#F5C542',
    badgeBgClass: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
    borderClass: 'border-amber-400/50',
  },
  {
    id: 'kamlesh',
    name: 'Kamlesh Motiwale',
    shortName: 'Kamlesh',
    seatLabel: 'Judge 2',
    accentHex: '#38BDF8',
    badgeBgClass: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
    borderClass: 'border-sky-400/50',
  },
  {
    id: 'manesh',
    name: 'Manesh Shah',
    shortName: 'Manesh',
    seatLabel: 'Judge 3',
    accentHex: '#34D399',
    badgeBgClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
    borderClass: 'border-emerald-400/50',
  },
];

export const CRITERIA_LIST: CriterionMeta[] = [
  { key: 'style', label: 'Style', min: 0, max: 100, step: 10, roundId: 'rampWalk' },
  { key: 'walk', label: 'Walk', min: 0, max: 100, step: 10, roundId: 'rampWalk' },
  { key: 'dressing', label: 'Dressing', min: 0, max: 100, step: 10, roundId: 'rampWalk' },
  { key: 'confidence', label: 'Confidence', min: 0, max: 150, step: 10, roundId: 'introduction' },
  { key: 'intro', label: 'Introduction', min: 0, max: 150, step: 10, roundId: 'introduction' },
  { key: 'gkQuiz', label: 'GK + Logic Quiz', min: 0, max: 200, step: 10, roundId: 'gkQuiz' },
  { key: 'talent', label: 'Hunar / Talent', min: 0, max: 200, step: 10, roundId: 'hunarTalent' },
  { key: 'games', label: 'Couple Games', min: 0, max: 100, step: 10, roundId: 'coupleGames' },
  {
    key: 'matchScore',
    label: 'Match the Following (+100 / -50)',
    min: -100,
    max: 200,
    step: 50,
    allowNegative: true,
    roundId: 'matchFollowing',
  },
  {
    key: 'danceScore',
    label: 'Dance Pe Chance Maar Le',
    min: 0,
    max: 200,
    step: 10,
    roundId: 'danceChance',
  },
  {
    key: 'rapidScore',
    label: 'Rapid Fire (+100 / -50)',
    min: -500,
    max: 1000,
    step: 10,
    allowNegative: true,
    roundId: 'rapidFire',
  },
  {
    key: 'surpriseScore',
    label: 'Surprise Element (Real Se Real Talk)',
    min: 0,
    max: 200,
    step: 10,
    roundId: 'surpriseElement',
  },
];

export const CRITERIA_BY_KEY: Record<ScoreField, CriterionMeta> = CRITERIA_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<ScoreField, CriterionMeta>
);

// Chronological order: Primary (1-5) -> GF1 (Match) -> GF2 (Dance) -> Final (Rapid Fire) -> Surprise Element (Last!)
export const ROUNDS: RoundMeta[] = [
  {
    id: 'rampWalk',
    stage: 'primary',
    numberLabel: 'Primary R1',
    orderIndex: 1,
    name: 'Round 1: Ramp Walk',
    shortName: 'Ramp Walk',
    maxPerJudge: 300,
    maxCombined: 900,
    description: 'Style (100), Walk (100), Dressing (100) — strictly in multiples of 10.',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'rampWalk'),
  },
  {
    id: 'introduction',
    stage: 'primary',
    numberLabel: 'Primary R2',
    orderIndex: 2,
    name: 'Round 2: Introduction',
    shortName: 'Introduction',
    maxPerJudge: 300,
    maxCombined: 900,
    stageControlledNote: '2-Minute (02:00) Tick-Tick LED Heart Timer Video.',
    description: 'Confidence (150) and Intro (150) — 300 per judge (900 total) in multiples of 10 • 2-Min Timer.',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'introduction'),
  },
  {
    id: 'gkQuiz',
    stage: 'primary',
    numberLabel: 'Primary R3',
    orderIndex: 3,
    name: 'Round 3: GK + Logic Quiz',
    shortName: 'GK Quiz',
    maxPerJudge: 200,
    maxCombined: 600,
    stageControlledNote: 'Golmaal GK + Lajawaab Logic • 1-Min LED Heart Timer • +100/j (+300) per Correct, 0 Incorrect.',
    description: '1 GK + 1 Logic per couple • Judge marks Correct (+100 × 3 = +300) or Incorrect (0).',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'gkQuiz'),
  },
  {
    id: 'hunarTalent',
    stage: 'primary',
    numberLabel: 'Primary R4',
    orderIndex: 4,
    name: 'Round 4: Hunar / Talent',
    shortName: 'Hunar / Talent',
    maxPerJudge: 200,
    maxCombined: 600,
    stageControlledNote: '2-Minute (02:00) Tick-Tick LED Heart Timer Video.',
    description: 'Couple Talent Showcase (0–200 per judge, 10-table scoring) • 2-Min LED Heart Timer.',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'hunarTalent'),
  },
  {
    id: 'coupleGames',
    stage: 'primary',
    numberLabel: 'Primary R5',
    orderIndex: 5,
    name: 'Round 5: Couple Games',
    shortName: 'Couple Games',
    maxPerJudge: 100,
    maxCombined: 300,
    description: 'Age-Group Couple Games — selects Top 10 (3 + 4 + 3) Grand Finale Toppers.',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'coupleGames'),
  },
  {
    id: 'matchFollowing',
    stage: 'finale',
    numberLabel: 'GF Round 1',
    orderIndex: 6,
    name: 'GF1: Match the Following',
    shortName: 'GF1: Match Following',
    maxPerJudge: 200,
    maxCombined: 600,
    allowsNegative: true,
    stageControlledNote: '5 Match Slides • 2-Minute (02:00) Tick-Tick LED Heart Timer • Limit -100 to 200/j (+100 / -50) • All 3 judges must match.',
    description: 'Grand Finale opener (-100 to 200/judge using +100 / -50; all 3 judges must match).',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'matchFollowing'),
  },
  {
    id: 'danceChance',
    stage: 'finale',
    numberLabel: 'GF Round 2',
    orderIndex: 7,
    name: 'GF2: Dance Pe Chance Maar Le',
    shortName: 'GF2: Dance Pe Chance',
    maxPerJudge: 200,
    maxCombined: 600,
    stageControlledNote: '1.5-minute (01:30) live stage countdown timer.',
    description: '1.5-minute couple dance challenge (0–200 per judge, 10-table).',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'danceChance'),
  },
  {
    id: 'rapidFire',
    stage: 'finale',
    numberLabel: 'GF Final Round',
    orderIndex: 8,
    name: 'Final Round: Rapid Fire Round',
    shortName: 'Rapid Fire',
    maxPerJudge: 1000,
    maxCombined: 3000,
    allowsNegative: true,
    stageControlledNote: 'Blue PPT + 2-Min Heart Backdrop • 30s/Q • Max 10 Qs • Max 2 Skips.',
    description: 'Grand Finale Rapid Fire: +100 right / -50 wrong per judge, max 2 skips.',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'rapidFire'),
  },
  {
    id: 'surpriseElement',
    stage: 'finale',
    numberLabel: 'Finale Bonus (Last)',
    orderIndex: 9,
    name: 'Surprise Element Round: Real Se Real Talk',
    shortName: 'Surprise Element',
    maxPerJudge: 200,
    maxCombined: 600,
    optionalSurprise: true,
    description: 'Optional Finale Finale after Rapid Fire (Real Se Real Talk, 0–200, zero negative).',
    criteria: CRITERIA_LIST.filter((c) => c.roundId === 'surpriseElement'),
  },
];

export const PRIMARY_ROUND_IDS: RoundId[] = ROUNDS.filter((r) => r.stage === 'primary').map(
  (r) => r.id
);

export function getActiveOrderedRounds(
  surpriseEnabled: boolean,
  enabledRounds?: Partial<Record<RoundId, boolean>>
): RoundMeta[] {
  return ROUNDS.filter((r) => {
    if (r.optionalSurprise && !surpriseEnabled) return false;
    if (enabledRounds && enabledRounds[r.id] === false) return false;
    return true;
  });
}

export const EVENT_LEADERSHIP = {
  presenter: 'JSG PUNE PARIWAR',
  title: 'MR. & MRS. JSG JODI NO. 1',
  motto: 'JAI JINENDRA • GROW MORE TO SERVE MORE',
  anchors: [
    { role: 'Event Anchor', name: 'Rekha Kangtani' },
    { role: 'Quiz Anchor', name: 'Hardik Sheth' },
  ],
  committee: [
    { role: 'Pune Zone Coordinator', name: 'Sujas Shah' },
    { role: 'Mr & Mrs Committee Coordinator', name: 'Kamleshji Motiwale' },
    { role: 'Pune Zone Secretary', name: 'Kalpak Shah' },
  ],
};

export const PRIMARY_MAX_PER_JUDGE = 1100;
export const PRIMARY_MAX_COMBINED = 3300;
export const DEFAULT_COUPLE_COUNT = 23;

export const AGE_GROUPS = [
  {
    id: 1 as const,
    label: 'Below 45 Years • Fluorescent (#1–#8)',
    shortLabel: '1–8 Fluorescent',
    ageScaleText: 'Below 45 Years',
    colorName: 'Fluorescent',
    topperQuota: 3, // Top 3 -> 1 Winner + 1 Runner-Up
    min: 1,
    max: 8,
  },
  {
    id: 2 as const,
    label: '46 to 54 Years • Red (#9–#17)',
    shortLabel: '9–17 Red',
    ageScaleText: '46 to 54 Years',
    colorName: 'Red',
    topperQuota: 4, // Top 4 -> 1 Winner + 1 Runner-Up
    min: 9,
    max: 17,
  },
  {
    id: 3 as const,
    label: '55 Years & Above • Blue (#18–#23)',
    shortLabel: '18–23 Blue',
    ageScaleText: '55 Years & Above',
    colorName: 'Blue',
    topperQuota: 3, // Top 3 -> 1 Winner + 1 Runner-Up
    min: 18,
    max: 23,
  },
];

// Official Couple Roster (Sr.No. #1–#23) revealed automatically after Primary rounds in the Grand Finale
export const OFFICIAL_COUPLE_NAMES: Record<number, string> = {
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
