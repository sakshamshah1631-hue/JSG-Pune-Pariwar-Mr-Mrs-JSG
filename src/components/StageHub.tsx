import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Users,
} from 'lucide-react';
import { EventState, QuizTurnRecord, RoundId } from '../types/event';
import { JUDGES } from '../data/eventConfig';
import {
  checkRoundUnlockGate,
  formatMMSS,
  getCoupleBatchStyle,
  getEligibleCouplesForRound,
  getFinaleCoupleDisplayName,
  isRoundEnabled,
} from '../lib/scoring';
import { GkQuizStage } from './GkQuizStage';
import { RapidFireStage } from './RapidFireStage';
import { LedHeartTimerCard } from './LedHeartTimerCard';

interface StageHubProps {
  state: EventState;
  onConsumeQuestion: (questionId: number) => Promise<void>;
  onConsumeGkPair: (pairNo: number) => Promise<void>;
  onResetGkPool: () => Promise<void>;
  onFullResetGk: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onPostStageScore: (payload: {
    roundId: 'gkQuiz' | 'matchFollowing' | 'rapidFire';
    coupleNo: number;
    perJudgeScore: number;
    turnRecord?: QuizTurnRecord;
    addUsedQuestionIds?: number[];
    addUsedGkPairNos?: number[];
  }) => Promise<{ ok: boolean; error?: string }>;
}

type StageTab =
  | 'introduction'
  | 'gkQuiz'
  | 'hunarTalent'
  | 'matchFollowing'
  | 'danceChance'
  | 'rapidFire'
  | 'surpriseElement';

const STAGE_TAB_ORDER: StageTab[] = [
  'introduction',
  'gkQuiz',
  'hunarTalent',
  'matchFollowing',
  'danceChance',
  'rapidFire',
  'surpriseElement',
];

const DANCE_DURATION_MS = 90_000;

export const StageHub: React.FC<StageHubProps> = ({
  state,
  onConsumeQuestion,
  onConsumeGkPair,
  onResetGkPool,
  onFullResetGk,
  onPostStageScore,
}) => {
  const defaultTab: StageTab = (() => {
    const priorityOrder: StageTab[] = [
      'rapidFire',
      'danceChance',
      'matchFollowing',
      'surpriseElement',
      'hunarTalent',
      'introduction',
      'gkQuiz',
    ];
    for (const c of priorityOrder) {
      if (state.roundStatuses[c] === 'live' && isRoundEnabled(state, c)) return c;
    }
    const firstEnabled = STAGE_TAB_ORDER.find((id) => isRoundEnabled(state, id));
    return firstEnabled ?? 'gkQuiz';
  })();

  const [tab, setTab] = useState<StageTab>(defaultTab);
  const [stageCoupleByTab, setStageCoupleByTab] = useState<Record<'introduction' | 'hunarTalent', number>>({
    introduction: 1,
    hunarTalent: 1,
  });

  useEffect(() => {
    if (!isRoundEnabled(state, tab)) {
      const next = STAGE_TAB_ORDER.find((id) => isRoundEnabled(state, id));
      if (next && next !== tab) setTab(next);
    }
  }, [state, tab]);

  // Top 10 eligible finalists for Grand Finale rounds
  const top10Couples = useMemo(
    () => getEligibleCouplesForRound(state, 'matchFollowing'),
    [state]
  );

  // GF2 Dance Pe Chance: couples whose marks are ALREADY entered by all 3 judges are removed from selectable pool
  const { remainingDanceCouples, completedDanceCouples } = useMemo(() => {
    const judgeIds = ['mansvi', 'kamlesh', 'manesh'] as const;
    const rem: typeof top10Couples = [];
    const done: typeof top10Couples = [];
    for (const c of top10Couples) {
      const allSub = judgeIds.every((j) =>
        Boolean(state.judgeRounds?.[j]?.danceChance?.[c.srNo]?.isSubmitted)
      );
      if (allSub) done.push(c);
      else rem.push(c);
    }
    return { remainingDanceCouples: rem, completedDanceCouples: done };
  }, [top10Couples, state.judgeRounds]);

  // Dance Pe Chance Maar Le 1.5-Minute Batch Timer State (4-5 couples per one-shot performance)
  const [selectedDanceBatch, setSelectedDanceBatch] = useState<number[]>(() =>
    remainingDanceCouples.slice(0, 5).map((c) => c.srNo)
  );
  const [danceMs, setDanceMs] = useState(DANCE_DURATION_MS);
  const [dancePhase, setDancePhase] = useState<'idle' | 'running' | 'paused' | 'ended'>('idle');
  const danceMsRef = useRef(danceMs);
  danceMsRef.current = danceMs;
  const danceTickRef = useRef<number | null>(null);

  useEffect(() => {
    const remSet = new Set(remainingDanceCouples.map((c) => c.srNo));
    setSelectedDanceBatch((prev) => {
      const filtered = prev.filter((sr) => remSet.has(sr));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [remainingDanceCouples]);

  const toggleDanceCouple = (srNo: number) => {
    setSelectedDanceBatch((prev) =>
      prev.includes(srNo) ? prev.filter((n) => n !== srNo) : [...prev, srNo]
    );
  };

  useEffect(() => {
    if (dancePhase !== 'running') {
      danceTickRef.current = null;
      return;
    }
    danceTickRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.max(0, now - (danceTickRef.current ?? now));
      danceTickRef.current = now;
      const next = Math.max(0, danceMsRef.current - delta);
      danceMsRef.current = next;
      setDanceMs(next);
      if (next <= 0) setDancePhase('ended');
    }, 80);
    return () => window.clearInterval(id);
  }, [dancePhase]);

  const matchGate = checkRoundUnlockGate(state, 'matchFollowing');
  const hunarGate = checkRoundUnlockGate(state, 'hunarTalent');

  const renderPrimaryTimedStage = (roundId: 'introduction' | 'hunarTalent') => {
    const isIntro = roundId === 'introduction';
    const eligible = getEligibleCouplesForRound(state, roundId);
    const activeSr = stageCoupleByTab[roundId] || eligible[0]?.srNo || 1;
    const activeCouple = eligible.find((c) => c.srNo === activeSr) ?? eligible[0];
    const batch = activeCouple ? getCoupleBatchStyle(activeCouple.srNo) : getCoupleBatchStyle(1);
    const gate = isIntro ? null : hunarGate;

    const completedCount = eligible.filter((c) =>
      JUDGES.every((j) => Boolean(state.judgeRounds?.[j.id]?.[roundId]?.[c.srNo]?.isSubmitted))
    ).length;

    const nextPendingCouple = (() => {
      const idx = eligible.findIndex((c) => c.srNo === activeSr);
      for (let offset = 1; offset <= eligible.length; offset++) {
        const cand = eligible[(Math.max(0, idx) + offset) % eligible.length];
        const done = JUDGES.every((j) =>
          Boolean(state.judgeRounds?.[j.id]?.[roundId]?.[cand.srNo]?.isSubmitted)
        );
        if (!done) return cand;
      }
      return eligible[(Math.max(0, idx) + 1) % eligible.length];
    })();

    return (
      <section className="gala-surface rounded-2xl p-4 sm:p-5 space-y-4 border-2 border-amber-400/45">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-start">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5" />
                  {isIntro
                    ? 'Primary Round 2 • 2-Minute Tick-Tick LED Heart Timer'
                    : 'Primary Round 4 • 2-Minute Tick-Tick LED Heart Timer'}
                </div>
                <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                  {isIntro ? 'R2: Introduction Stage & Timer' : 'R4: Hunar / Talent Stage & Timer'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  {isIntro
                    ? 'Run the 2-Minute LED Heart Countdown on stage while Judges score Confidence (150) & Introduction (150) on their Judge Panels (300/j max).'
                    : 'Run the 2-Minute LED Heart Countdown for each couple’s Talent performance while Judges score 0–200/j (10-table) on their Judge Panels.'}
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-[#030A26] border border-amber-400/40 text-xs font-extrabold text-amber-300 shrink-0 self-start sm:self-center">
                {completedCount} / {eligible.length} Fully Submitted
              </span>
            </div>

            {gate && !gate.allowed && (
              <div className="rounded-xl p-3 bg-amber-950/60 border border-amber-400/50 text-xs text-amber-100">
                Pending Previous Round Gate: {gate.blockingRoundName} still has unsubmitted couples before judges can score R4 (or toggle Unlock Round in Admin Control).
              </div>
            )}

            {/* Current Performing Couple Selector & Next Quick Jump */}
            <div className="rounded-2xl p-4 bg-[#030A26] border border-amber-400/35 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    On Stage Couple:
                  </span>
                  <select
                    value={activeCouple?.srNo ?? 1}
                    onChange={(e) =>
                      setStageCoupleByTab((prev) => ({
                        ...prev,
                        [roundId]: Number(e.target.value),
                      }))
                    }
                    className={`px-3 py-1.5 rounded-xl bg-[#061342] border-2 text-xs sm:text-sm font-extrabold text-white ${batch.cardBorderClass}`}
                  >
                    {eligible.map((c) => (
                      <option key={c.srNo} value={c.srNo}>
                        Couple #{c.srNo} {c.name ? `— ${c.name}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {nextPendingCouple && (
                  <button
                    type="button"
                    onClick={() =>
                      setStageCoupleByTab((prev) => ({
                        ...prev,
                        [roundId]: nextPendingCouple.srNo,
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs hover:brightness-105"
                  >
                    Next Couple (#{nextPendingCouple.srNo})
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {activeCouple && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-white/10">
                  {JUDGES.map((j) => {
                    const entry = state.judgeRounds?.[j.id]?.[roundId]?.[activeCouple.srNo];
                    const isSub = Boolean(entry?.isSubmitted);
                    return (
                      <div
                        key={j.id}
                        className={`rounded-xl px-3 py-2 border flex items-center justify-between text-xs font-bold ${
                          isSub
                            ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200'
                            : 'bg-[#07164D]/60 border-amber-400/30 text-amber-100'
                        }`}
                      >
                        <span>{j.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            isSub
                              ? 'bg-emerald-500/25 text-emerald-200'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {isSub ? 'Submitted ✓' : 'Pending'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Couple Overview Grid (23 Couples) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {eligible.map((c) => {
                const subCount = JUDGES.filter((j) =>
                  Boolean(state.judgeRounds?.[j.id]?.[roundId]?.[c.srNo]?.isSubmitted)
                ).length;
                const isActive = activeCouple?.srNo === c.srNo;
                const cBatch = getCoupleBatchStyle(c.srNo);
                return (
                  <button
                    key={c.srNo}
                    type="button"
                    onClick={() =>
                      setStageCoupleByTab((prev) => ({ ...prev, [roundId]: c.srNo }))
                    }
                    className={`px-2.5 py-2 rounded-xl border text-left transition flex items-center justify-between gap-1.5 ${
                      isActive
                        ? 'bg-amber-400/20 border-amber-400 text-white'
                        : subCount === 3
                        ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200'
                        : 'bg-[#030A26] border-white/10 text-slate-300 hover:border-amber-400/50'
                    }`}
                  >
                    <span className={`px-1.5 py-0.5 rounded text-[11px] font-extrabold border ${cBatch.pillClass}`}>
                      #{c.srNo}
                    </span>
                    <span className="text-[11px] font-bold tabular-nums">
                      {subCount}/3
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <LedHeartTimerCard
            key={`${roundId}-led-timer`}
            title={isIntro ? 'R2 Introduction • 2-Min Heart' : 'R4 Hunar/Talent • 2-Min Heart'}
            clockLabel="2-Min Clock"
            durationMs={120_000}
            startOffsetSec={0}
            startButtonLabel="Start 2-Min"
            resetButtonLabel="Reset"
            subtitle={
              isIntro
                ? 'LED Heart 02:00 → 00:00 • Introduction'
                : 'LED Heart 02:00 → 00:00 • Hunar / Talent'
            }
          />
        </div>
      </section>
    );
  };

  // STRICT Chronological Tab Sequence: Primary (R2 -> R3 -> R4) -> GF1 -> GF2 -> Final Rapid Fire -> Surprise Element LAST
  const stageTabs = (
    [
      { id: 'introduction', label: 'Primary R2: Introduction', sub: '2-Min LED Heart Timer • 300 Max' },
      { id: 'gkQuiz', label: 'Primary R3: GK + Logic', sub: '1-Min Heart Timer • +100/j' },
      { id: 'hunarTalent', label: 'Primary R4: Hunar / Talent', sub: '2-Min LED Heart Timer • 200 Max' },
      { id: 'matchFollowing', label: 'GF1: Match Following', sub: '1.5-Min LED Timer • -100 to 200' },
      { id: 'danceChance', label: 'GF2: Dance Pe Chance', sub: '1.5-Min Batch Timer • 200 Max' },
      { id: 'rapidFire', label: 'Final: Rapid Fire (2-Min Sync)', sub: '2-Device Live Mirror + Video' },
      {
        id: 'surpriseElement',
        label: 'Final Bonus: Surprise Element',
        sub: 'Real Se Real Talk (200 Max)',
      },
    ] as { id: StageTab; label: string; sub: string }[]
  ).filter((t) => isRoundEnabled(state, t.id as RoundId));

  return (
    <div className="space-y-4">
      <div className="gala-surface rounded-2xl p-2.5 flex flex-wrap gap-2">
        {stageTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl border text-left transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 border-amber-200 shadow-md'
                : 'bg-[#07164D] text-white border-amber-400/35 hover:border-amber-400 hover:bg-[#0B206D]'
            }`}
          >
            <div
              className={`text-xs sm:text-sm font-extrabold ${
                tab === t.id ? 'text-slate-950' : 'text-white'
              }`}
            >
              {t.label}
            </div>
            <div
              className={`text-[10px] ${
                tab === t.id ? 'text-slate-900 font-semibold' : 'text-amber-200/85'
              }`}
            >
              {t.sub}
            </div>
          </button>
        ))}
      </div>

      {/* PRIMARY ROUND 2: INTRODUCTION (2-MINUTE LED HEART TIMER) */}
      {tab === 'introduction' && renderPrimaryTimedStage('introduction')}

      {/* PRIMARY ROUND 3: COMBINED GOLMAAL GK + LAJAWAAB LOGIC QUIZ (ALWAYS OPEN, RANDOM ONLY) */}
      {tab === 'gkQuiz' && (
        <GkQuizStage
          state={state}
          onConsumeGkPair={onConsumeGkPair}
          onResetGkPool={onResetGkPool}
          onFullResetGk={onFullResetGk}
          onPostStageScore={onPostStageScore}
        />
      )}

      {/* PRIMARY ROUND 4: HUNAR / TALENT (2-MINUTE LED HEART TIMER) */}
      {tab === 'hunarTalent' && renderPrimaryTimedStage('hunarTalent')}

      {/* GF1: MATCH THE FOLLOWING — JUDGE-ONLY SCORING MONITOR + 1.5-MIN LED HEART TIMER */}
      {tab === 'matchFollowing' && (
        <section className="gala-surface rounded-2xl p-5 sm:p-6 space-y-5 border-2 border-amber-400/45">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Grand Finale Round 1 • Top 10 Toppers (3 + 4 + 3) • 1.5-Min Heart Timer
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                GF1: Match the Following (Judges Only • -100 to 200)
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Admin does <strong>NOT</strong> score Match the Following. Start the <strong>1:30 LED Heart Timer</strong> on stage while all 3 Judges mark independently (<strong>-100 to 200/judge</strong> using <strong>+100 / -50</strong>) — scores publish only when <strong>all 3 judges match the exact same number</strong>.
              </p>
            </div>
          </div>

          {!matchGate.allowed && (
            <div className="rounded-xl p-3 bg-amber-950/60 border border-amber-400/50 text-xs text-amber-100">
              Pending Primary Submission Gate: {matchGate.blockingRoundName} still has unsubmitted couples.
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-start">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {top10Couples.map((c) => {
                const all3 = ['mansvi', 'kamlesh', 'manesh'] as const;
                const entries = all3.map((j) => ({
                  id: j,
                  label: j === 'mansvi' ? 'Mansvi' : j === 'kamlesh' ? 'Kamlesh' : 'Manesh',
                  e: state.judgeRounds?.[j]?.matchFollowing?.[c.srNo],
                }));
                const allSub = entries.every((x) => Boolean(x.e?.isSubmitted));
                const vals = entries
                  .map((x) =>
                    x.e?.pendingMatchScore !== null && x.e?.pendingMatchScore !== undefined
                      ? x.e.pendingMatchScore
                      : x.e?.isSubmitted && x.e?.submitted
                      ? x.e.submitted.matchScore ?? null
                      : null
                  )
                  .filter((v): v is number => v !== null);
                const hasMismatch = vals.length > 1 && new Set(vals).size > 1;
                const matchedVal = allSub ? entries[0].e?.submitted?.matchScore ?? 0 : null;

                return (
                  <div
                    key={c.srNo}
                    className={`rounded-xl p-3.5 border flex flex-col gap-2 ${
                      allSub
                        ? 'bg-emerald-950/25 border-emerald-400/50'
                        : hasMismatch
                        ? 'bg-red-950/25 border-red-400/60'
                        : 'bg-[#030A26] border-amber-400/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-white">
                        #{c.srNo} — {getFinaleCoupleDisplayName(c.srNo, c.name)}
                      </span>
                      {allSub ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-extrabold">
                          3/3 Matched ({matchedVal}/j)
                        </span>
                      ) : hasMismatch ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-400/60 text-red-300 text-[10px] font-extrabold">
                          Mismatch — Judges Re-Checking
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                          Waiting for Judges
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {entries.map((x) => {
                        const isSub = Boolean(x.e?.isSubmitted);
                        const hasPend =
                          x.e?.pendingMatchScore !== null && x.e?.pendingMatchScore !== undefined;
                        return (
                          <span
                            key={x.id}
                            className={`px-2 py-0.5 rounded-full border font-semibold ${
                              isSub
                                ? 'bg-emerald-950 border-emerald-400/50 text-emerald-300'
                                : hasPend
                                ? 'bg-amber-950 border-amber-400/50 text-amber-200'
                                : 'bg-slate-900 border-slate-600 text-slate-300'
                            }`}
                          >
                            {x.label}:{' '}
                            {isSub
                              ? `Submitted (${x.e?.submitted?.matchScore ?? 0})`
                              : hasPend
                              ? `Entered (${x.e?.pendingMatchScore})`
                              : 'Pending'}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <LedHeartTimerCard
              key="gf1-led-timer"
              title="GF1 Match • 1.5-Min Heart"
              clockLabel="1.5-Min Clock"
              durationMs={90_000}
              startOffsetSec={30}
              startButtonLabel="Start 1.5-Min"
              resetButtonLabel="Reset"
              subtitle="LED Heart 01:30 → 00:00 • Match Following"
            />
          </div>
        </section>
      )}

      {/* GF2: DANCE PE CHANCE MAAR LE — BATCH OF 4–5 COUPLES IN ONE SHOT */}
      {tab === 'danceChance' && (
        <section className="gala-surface rounded-2xl p-5 sm:p-6 space-y-5 border-2 border-amber-400/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Grand Finale Round 2 • Batch Performance (4–5 Couples in One Shot)
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2 mt-0.5">
                <Music className="w-6 h-6 text-amber-400" />
                GF2: Dance Pe Chance Maar Le
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Select <strong>4–5 performing couples</strong> for this slot, then start the <strong>1:30 timer</strong>. Once 1:30 finishes, the timer clears; after judges submit marks, scored couples are removed so remaining couples can be selected next.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="px-3 py-1.5 rounded-xl bg-[#030A26] border border-amber-400/40 text-xs font-extrabold text-amber-300">
                Remaining: {remainingDanceCouples.length} / {top10Couples.length}
              </span>
            </div>
          </div>

          {remainingDanceCouples.length === 0 ? (
            <div className="rounded-2xl p-8 bg-emerald-950/30 border-2 border-emerald-400/60 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-xl font-extrabold text-white">
                All {top10Couples.length} Top 10 Finalists Have Completed Dance Pe Chance!
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                All 3 judges have submitted marks for every finalist couple in this round.
              </p>
            </div>
          ) : (
            <>
              {/* Multi-Select Couple Batch Grid */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    Select Couples for This One-Shot Batch ({selectedDanceBatch.length} Selected)
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={dancePhase === 'running' || dancePhase === 'paused'}
                      onClick={() =>
                        setSelectedDanceBatch(remainingDanceCouples.slice(0, 4).map((c) => c.srNo))
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#040D32] border border-amber-400/45 text-[11px] font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-45 transition"
                    >
                      Pick 4
                    </button>
                    <button
                      type="button"
                      disabled={dancePhase === 'running' || dancePhase === 'paused'}
                      onClick={() =>
                        setSelectedDanceBatch(remainingDanceCouples.slice(0, 5).map((c) => c.srNo))
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#040D32] border border-amber-400/45 text-[11px] font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-45 transition"
                    >
                      Pick 5
                    </button>
                    <button
                      type="button"
                      disabled={dancePhase === 'running' || dancePhase === 'paused'}
                      onClick={() => setSelectedDanceBatch([])}
                      className="px-2.5 py-1 rounded-lg bg-[#040D32] border border-slate-600 text-[11px] font-bold text-slate-300 hover:text-white disabled:opacity-45 transition"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {remainingDanceCouples.map((c) => {
                    const isPicked = selectedDanceBatch.includes(c.srNo);
                    const judgeIds = ['mansvi', 'kamlesh', 'manesh'] as const;
                    const subCount = judgeIds.filter((j) =>
                      Boolean(state.judgeRounds?.[j]?.danceChance?.[c.srNo]?.isSubmitted)
                    ).length;
                    return (
                      <button
                        key={c.srNo}
                        type="button"
                        disabled={dancePhase === 'running' || dancePhase === 'paused'}
                        onClick={() => toggleDanceCouple(c.srNo)}
                        className={`rounded-xl p-3 border-2 text-left transition flex items-center justify-between gap-2 disabled:opacity-75 ${
                          isPicked
                            ? 'bg-gradient-to-r from-amber-500/25 to-orange-500/15 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.2)]'
                            : 'bg-[#030A26] border-slate-700/80 hover:border-amber-400/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-extrabold border ${
                                isPicked
                                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                                  : 'bg-[#081A5C] text-amber-300 border-amber-400/40'
                              }`}
                            >
                              #{c.srNo}
                            </span>
                            <span className="font-bold text-sm text-white truncate">
                              {getFinaleCoupleDisplayName(c.srNo, c.name)}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-300 mt-1">
                            Marks Entered: <strong className="text-amber-300">{subCount}/3 Judges</strong>
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 text-xs font-black ${
                            isPicked
                              ? 'bg-amber-400 border-amber-200 text-slate-950'
                              : 'border-slate-500 text-transparent'
                          }`}
                        >
                          ✓
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Timer Card: Disappears after 01:30 completes so judges enter marks & next batch can be chosen */}
              {dancePhase !== 'ended' ? (
                <div className="max-w-2xl mx-auto rounded-3xl p-6 sm:p-7 bg-[#051142] border-2 border-amber-400/60 space-y-5 shadow-2xl text-center">
                  <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase">
                    <Timer className="w-4 h-4 shrink-0" />
                    <span>
                      1.5-Minute Timer • Batch:{' '}
                      {selectedDanceBatch.length > 0
                        ? selectedDanceBatch.map((n) => `#${n}`).join(', ')
                        : 'Select couples above'}
                    </span>
                  </div>

                  <div
                    className={`font-mono text-6xl font-black tabular-nums ${
                      danceMs <= 15000 && dancePhase === 'running'
                        ? 'text-orange-400'
                        : 'text-white'
                    }`}
                  >
                    {formatMMSS(danceMs / 1000)}
                  </div>

                  <div className="h-3.5 rounded-full bg-[#02071A] border border-amber-400/40 p-0.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-100 bg-gradient-to-r from-amber-400 to-orange-500"
                      style={{ width: `${Math.max(0, (danceMs / DANCE_DURATION_MS) * 100)}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap justify-center gap-3">
                    {dancePhase === 'idle' ? (
                      <button
                        type="button"
                        disabled={selectedDanceBatch.length === 0}
                        onClick={() => {
                          setDanceMs(DANCE_DURATION_MS);
                          danceMsRef.current = DANCE_DURATION_MS;
                          setDancePhase('running');
                        }}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm shadow-lg disabled:opacity-45"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Start 1.5-Min Dance Timer ({selectedDanceBatch.length} Couples)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setDancePhase((p) => (p === 'running' ? 'paused' : 'running'))
                        }
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm"
                      >
                        {dancePhase === 'running' ? (
                          <>
                            <Pause className="w-4 h-4" /> Pause Timer
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" /> Resume
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setDancePhase('idle');
                        setDanceMs(DANCE_DURATION_MS);
                        danceMsRef.current = DANCE_DURATION_MS;
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#040B27] border border-slate-600 text-slate-200 font-bold text-sm"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Reset (01:30)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="max-w-2xl mx-auto rounded-2xl p-5 bg-[#041136] border-2 border-emerald-400/65 text-center space-y-3 shadow-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-extrabold uppercase">
                    <CheckCircle2 className="w-4 h-4" />
                    1:30 Timer Completed — Timer Cleared
                  </div>
                  <h3 className="text-lg font-extrabold text-white">
                    Judges: Enter &amp; Submit Marks for Batch ({selectedDanceBatch.map((n) => `#${n}`).join(', ') || 'All Scored!'})
                  </h3>
                  <p className="text-xs text-slate-300">
                    Each couple disappears automatically from the selectable list as soon as all 3 judges submit their marks (0–200 each).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDancePhase('idle');
                      setDanceMs(DANCE_DURATION_MS);
                      danceMsRef.current = DANCE_DURATION_MS;
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm"
                  >
                    <Timer className="w-4 h-4" />
                    Ready Next Batch Timer (01:30)
                  </button>
                </div>
              )}
            </>
          )}

          {completedDanceCouples.length > 0 && (
            <div className="rounded-xl p-3 bg-emerald-950/25 border border-emerald-400/35 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-emerald-300">
                Completed &amp; Removed ({completedDanceCouples.length}):
              </span>
              {completedDanceCouples.map((c) => (
                <span
                  key={c.srNo}
                  className="px-2 py-0.5 rounded-full bg-emerald-900/60 border border-emerald-400/40 text-emerald-200 font-bold"
                >
                  #{c.srNo} {getFinaleCoupleDisplayName(c.srNo, c.name)}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* FINAL ROUND: RAPID FIRE (Two-Device Admin Live Mirror) */}
      {tab === 'rapidFire' && (
        <RapidFireStage
          state={state}
          onConsumeQuestion={onConsumeQuestion}
          onPostRapidFireScore={async (coupleNo, perJudgeScore, turnRecord, addUsedQuestionIds) =>
            onPostStageScore({
              roundId: 'rapidFire',
              coupleNo,
              perJudgeScore,
              turnRecord,
              addUsedQuestionIds,
            })
          }
        />
      )}

      {/* SURPRISE ELEMENT ROUND (STRICTLY LAST — AFTER RAPID FIRE) */}
      {tab === 'surpriseElement' && state.surpriseElementEnabled && (
        <section className="gala-surface rounded-2xl p-6 sm:p-8 space-y-4 border-2 border-amber-400/60 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-bold uppercase">
            <Sparkles className="w-4 h-4" />
            Final Bonus Round (After Rapid Fire)
          </div>
          <h2 className="font-display text-3xl font-extrabold gold-shimmer-text">
            Surprise Element Round — Real Se Real Talk
          </h2>
          <p className="text-sm text-slate-200 max-w-2xl mx-auto">
            Each of the 3 judges scores up to <strong>200 Points</strong> (in multiples of 10, zero negative marking) directly on their Judge Panel and clicks <strong>Submit</strong>.
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#040D32] border border-emerald-400/40 text-xs font-bold text-emerald-300">
            <Flame className="w-4 h-4" />
            No Negative Marking • Max 200 / Judge (600 Combined)
          </div>
        </section>
      )}
    </div>
  );
};
