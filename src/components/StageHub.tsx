import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react';
import { EventState, QuizTurnRecord, RoundId } from '../types/event';
import {
  checkRoundUnlockGate,
  formatMMSS,
  getEligibleCouplesForRound,
  getFinaleCoupleDisplayName,
  isRoundEnabled,
} from '../lib/scoring';
import { GkQuizStage } from './GkQuizStage';
import { RapidFireStage } from './RapidFireStage';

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

type StageTab = 'gkQuiz' | 'matchFollowing' | 'danceChance' | 'rapidFire' | 'surpriseElement';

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
    const candidates: StageTab[] = ['rapidFire', 'danceChance', 'matchFollowing', 'surpriseElement', 'gkQuiz'];
    for (const c of candidates) {
      if (state.roundStatuses[c] === 'live' && isRoundEnabled(state, c)) return c;
    }
    const firstEnabled = (['gkQuiz', 'matchFollowing', 'danceChance', 'rapidFire', 'surpriseElement'] as StageTab[]).find(
      (id) => isRoundEnabled(state, id)
    );
    return firstEnabled ?? 'gkQuiz';
  })();

  const [tab, setTab] = useState<StageTab>(defaultTab);

  useEffect(() => {
    if (!isRoundEnabled(state, tab)) {
      const next = (['gkQuiz', 'matchFollowing', 'danceChance', 'rapidFire', 'surpriseElement'] as StageTab[]).find(
        (id) => isRoundEnabled(state, id)
      );
      if (next && next !== tab) setTab(next);
    }
  }, [state, tab]);

  // Top 10 eligible finalists for Grand Finale rounds
  const top10Couples = useMemo(
    () => getEligibleCouplesForRound(state, 'matchFollowing'),
    [state]
  );

  // Dance Pe Chance Maar Le 1.5-Minute Timer State
  const [danceCoupleNo, setDanceCoupleNo] = useState<number>(top10Couples[0]?.srNo ?? 1);
  const [danceMs, setDanceMs] = useState(DANCE_DURATION_MS);
  const [dancePhase, setDancePhase] = useState<'idle' | 'running' | 'paused' | 'ended'>('idle');
  const danceMsRef = useRef(danceMs);
  danceMsRef.current = danceMs;
  const danceTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!top10Couples.some((c) => c.srNo === danceCoupleNo) && top10Couples[0]) {
      setDanceCoupleNo(top10Couples[0].srNo);
    }
  }, [top10Couples, danceCoupleNo]);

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

  // STRICT Chronological Tab Sequence: Primary R3 -> GF1 -> GF2 -> Final Rapid Fire -> Surprise Element LAST
  const stageTabs = (
    [
      { id: 'gkQuiz', label: 'Primary R3: GK + Logic', sub: '1-Min Heart Timer • +100/j' },
      { id: 'matchFollowing', label: 'GF1: Match Following', sub: '+100 / -50 Top 10' },
      { id: 'danceChance', label: 'GF2: Dance Pe Chance', sub: '1.5-Min Timer • 200 Max' },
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

      {/* GF1: MATCH THE FOLLOWING — JUDGE-ONLY SCORING MONITOR (ZERO ADMIN SCORING) */}
      {tab === 'matchFollowing' && (
        <section className="gala-surface rounded-2xl p-5 sm:p-6 space-y-5 border-2 border-amber-400/45">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Grand Finale Round 1 • Top 10 Toppers (3 + 4 + 3)
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                GF1: Match the Following (Judges Only • Max 200/j)
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Admin does <strong>NOT</strong> score Match the Following. All 3 Judges mark independently on their Judge Panels (Max <strong>200/judge</strong>) — scores publish only when <strong>all 3 judges match the exact same number</strong>.
              </p>
            </div>
          </div>

          {!matchGate.allowed && (
            <div className="rounded-xl p-3 bg-amber-950/60 border border-amber-400/50 text-xs text-amber-100">
              Pending Primary Submission Gate: {matchGate.blockingRoundName} still has unsubmitted couples.
            </div>
          )}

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
        </section>
      )}

      {/* GF2: DANCE PE CHANCE MAAR LE */}
      {tab === 'danceChance' && (
        <section className="gala-surface rounded-2xl p-6 space-y-5 border-2 border-amber-400/50 text-center">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Grand Finale Round 2 • Top 10 Finalists
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2 mt-0.5">
                <Music className="w-6 h-6 text-amber-400" />
                GF2: Dance Pe Chance Maar Le
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                1.5-minute timer • Each judge scores <strong>0–200</strong> in 10-table on their locked panel.
              </p>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-amber-300 mb-1">
                Performing Finalist Couple
              </label>
              <select
                value={danceCoupleNo}
                onChange={(e) => {
                  setDanceCoupleNo(Number(e.target.value));
                  setDancePhase('idle');
                  setDanceMs(DANCE_DURATION_MS);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#030A26] border border-amber-400/50 text-sm font-bold text-white"
              >
                {top10Couples.map((c) => (
                  <option key={c.srNo} value={c.srNo}>
                    Couple #{c.srNo} — {getFinaleCoupleDisplayName(c.srNo, c.name)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-w-xl mx-auto rounded-3xl p-7 bg-[#051142] border-2 border-amber-400/60 space-y-5 shadow-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase">
              <Timer className="w-4 h-4" />
              1.5-Minute Countdown • #{danceCoupleNo} {getFinaleCoupleDisplayName(danceCoupleNo, state.couples.find((c) => c.srNo === danceCoupleNo)?.name)}
            </div>

            <div
              className={`font-mono text-6xl font-black tabular-nums ${
                dancePhase === 'ended'
                  ? 'text-red-400 animate-pulse'
                  : danceMs <= 15000 && dancePhase === 'running'
                  ? 'text-orange-400'
                  : 'text-white'
              }`}
            >
              {dancePhase === 'ended' ? "TIME'S UP!" : formatMMSS(danceMs / 1000)}
            </div>

            <div className="h-3.5 rounded-full bg-[#02071A] border border-amber-400/40 p-0.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  dancePhase === 'ended' ? 'bg-red-500' : 'bg-gradient-to-r from-amber-400 to-orange-500'
                }`}
                style={{ width: `${Math.max(0, (danceMs / DANCE_DURATION_MS) * 100)}%` }}
              />
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {dancePhase === 'idle' || dancePhase === 'ended' ? (
                <button
                  type="button"
                  onClick={() => {
                    setDanceMs(DANCE_DURATION_MS);
                    danceMsRef.current = DANCE_DURATION_MS;
                    setDancePhase('running');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm shadow-lg"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start 1.5-Min Dance Timer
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
