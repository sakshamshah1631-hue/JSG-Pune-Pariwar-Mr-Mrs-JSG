import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Timer,
  XCircle,
} from 'lucide-react';
import { EventState, QuizTurnRecord, RoundId } from '../types/event';
import {
  checkRoundUnlockGate,
  formatMMSS,
  getEligibleCouplesForRound,
  isRoundEnabled,
} from '../lib/scoring';
import { RapidFireStage } from './RapidFireStage';

interface StageHubProps {
  state: EventState;
  onConsumeQuestion: (questionId: number) => Promise<void>;
  onPostStageScore: (payload: {
    roundId: 'gkQuiz' | 'matchFollowing' | 'rapidFire';
    coupleNo: number;
    perJudgeScore: number;
    turnRecord?: QuizTurnRecord;
    addUsedQuestionIds?: number[];
  }) => Promise<{ ok: boolean; error?: string }>;
}

type StageTab = 'gkQuiz' | 'matchFollowing' | 'danceChance' | 'rapidFire' | 'surpriseElement';

const DANCE_DURATION_MS = 90_000;

export const StageHub: React.FC<StageHubProps> = ({
  state,
  onConsumeQuestion,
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

  // Match the Following interactive state
  const top10Couples = useMemo(
    () => getEligibleCouplesForRound(state, 'matchFollowing'),
    [state]
  );
  const [matchCoupleNo, setMatchCoupleNo] = useState<number>(top10Couples[0]?.srNo ?? 1);
  const [matchCorrect, setMatchCorrect] = useState(0);
  const [matchWrong, setMatchWrong] = useState(0);
  const [matchMsg, setMatchMsg] = useState<string | null>(null);
  const [matchErr, setMatchErr] = useState<string | null>(null);

  // Dance Pe Chance Maar Le 1.5-Minute Timer State
  const [danceCoupleNo, setDanceCoupleNo] = useState<number>(top10Couples[0]?.srNo ?? 1);
  const [danceMs, setDanceMs] = useState(DANCE_DURATION_MS);
  const [dancePhase, setDancePhase] = useState<'idle' | 'running' | 'paused' | 'ended'>('idle');
  const danceMsRef = useRef(danceMs);
  danceMsRef.current = danceMs;
  const danceTickRef = useRef<number | null>(null);

  // GK Quiz Ready Slot quick score helper
  const [gkCoupleNo, setGkCoupleNo] = useState<number>(state.couples[0]?.srNo ?? 1);
  const [gkPoints, setGkPoints] = useState<number>(0);
  const [gkMsg, setGkMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!top10Couples.some((c) => c.srNo === matchCoupleNo) && top10Couples[0]) {
      setMatchCoupleNo(top10Couples[0].srNo);
    }
    if (!top10Couples.some((c) => c.srNo === danceCoupleNo) && top10Couples[0]) {
      setDanceCoupleNo(top10Couples[0].srNo);
    }
  }, [top10Couples, matchCoupleNo, danceCoupleNo]);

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

  const matchPerJudge = matchCorrect * 100 - matchWrong * 50;
  const matchGate = checkRoundUnlockGate(state, 'matchFollowing');
  const gkGate = checkRoundUnlockGate(state, 'gkQuiz');

  const handleSubmitMatch = async () => {
    setMatchMsg(null);
    setMatchErr(null);
    const res = await onPostStageScore({
      roundId: 'matchFollowing',
      coupleNo: matchCoupleNo,
      perJudgeScore: matchPerJudge,
      turnRecord: {
        coupleNo: matchCoupleNo,
        roundId: 'matchFollowing',
        questionsAttempted: matchCorrect + matchWrong,
        correctCount: matchCorrect,
        wrongCount: matchWrong,
        skippedCount: 0,
        timedOutCount: 0,
        perJudgeDelta: matchPerJudge,
        combinedDelta: matchPerJudge * 3,
        syncedToJudges: true,
        updatedAt: new Date().toISOString(),
      },
    });
    if (!res.ok) {
      setMatchErr(res.error || 'Could not post Match the Following score');
      return;
    }
    setMatchMsg(
      `Posted ${matchPerJudge >= 0 ? `+${matchPerJudge}` : matchPerJudge} per judge (${
        matchPerJudge * 3 >= 0 ? `+${matchPerJudge * 3}` : matchPerJudge * 3
      } combined) for Couple #${matchCoupleNo}!`
    );
  };

  const handleSubmitGkQuick = async () => {
    setGkMsg(null);
    const res = await onPostStageScore({
      roundId: 'gkQuiz',
      coupleNo: gkCoupleNo,
      perJudgeScore: gkPoints,
    });
    if (res.ok) {
      setGkMsg(`Saved ${gkPoints} per judge for Couple #${gkCoupleNo} in Round 3: GK Quiz!`);
    } else {
      setGkMsg(res.error || 'Locked until previous couple rounds submit cleanly.');
    }
  };

  // STRICT Chronological Tab Sequence: Primary R3 -> GF1 -> GF2 -> Final Rapid Fire -> Surprise Element LAST
  const stageTabs = (
    [
      { id: 'gkQuiz', label: 'Primary R3: GK Quiz', sub: 'GK Deck Slot (0–100)' },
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

      {/* PRIMARY ROUND 3: GK QUIZ */}
      {tab === 'gkQuiz' && (
        <section className="gala-surface rounded-2xl p-6 space-y-5 border-2 border-sky-400/40">
          <div className="border-b border-white/10 pb-3">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Primary Selection Round 3 (Part of Per-Couple Entry Combo)
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2 mt-0.5">
              <BookOpen className="w-6 h-6 text-sky-300" />
              Round 3: GK Quiz — PPT Stage Slot Ready
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Ready for your GK PPT upload. Judges also score <strong>0–100</strong> (multiples of 10) per couple on their locked Judge Panels.
            </p>
          </div>

          {!gkGate.allowed && (
            <div className="rounded-xl p-3 bg-amber-950/60 border border-amber-400/50 text-xs text-amber-100">
              Gate Status: Waiting for previous couple/round submissions.
            </div>
          )}

          <div className="rounded-2xl p-4 bg-[#040D32] border border-sky-400/35 space-y-3">
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              Quick Couple GK Score Poster (10-Table • 0–100 per Judge)
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Couple</label>
                <select
                  value={gkCoupleNo}
                  onChange={(e) => setGkCoupleNo(Number(e.target.value))}
                  className="px-3 py-2 rounded-lg bg-[#02071A] border border-sky-400/40 text-sm font-bold text-white"
                >
                  {state.couples.map((c) => (
                    <option key={c.srNo} value={c.srNo}>
                      #{c.srNo} {c.name ? `— ${c.name}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setGkPoints(v)}
                    className={`px-3 py-2 rounded-lg text-xs font-extrabold border ${
                      gkPoints === v
                        ? 'bg-sky-400 text-slate-950 border-sky-200'
                        : 'bg-[#02071A] text-slate-200 border-slate-700'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void handleSubmitGkQuick()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs"
              >
                <Plus className="w-4 h-4" />
                Submit {gkPoints} to 3 Judges
              </button>
            </div>
            {gkMsg && <div className="text-xs font-semibold text-amber-300">{gkMsg}</div>}
          </div>
        </section>
      )}

      {/* GF1: MATCH THE FOLLOWING */}
      {tab === 'matchFollowing' && (
        <section className="gala-surface rounded-2xl p-5 sm:p-6 space-y-5 border-2 border-amber-400/45">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Grand Finale Round 1 • Top 10 Toppers (3 + 4 + 3)
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                GF1: Match the Following (+100 / -50)
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Correct = <strong>+100 each judge (+300 total)</strong> • Incorrect ={' '}
                <strong>-50 each judge (-150 total)</strong>.
              </p>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-amber-300 mb-1">
                Select Top 10 Finalist
              </label>
              <select
                value={matchCoupleNo}
                onChange={(e) => {
                  setMatchCoupleNo(Number(e.target.value));
                  setMatchCorrect(0);
                  setMatchWrong(0);
                  setMatchMsg(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#030A26] border border-amber-400/50 text-sm font-bold text-white"
              >
                {top10Couples.map((c) => (
                  <option key={c.srNo} value={c.srNo}>
                    Couple #{c.srNo} {c.name ? `— ${c.name}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!matchGate.allowed && (
            <div className="rounded-xl p-3 bg-amber-950/60 border border-amber-400/50 text-xs text-amber-100">
              Pending Primary Submission Gate: {matchGate.blockingRoundName} still has unsubmitted couples.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setMatchCorrect((c) => c + 1)}
              className="rounded-2xl p-6 bg-emerald-700/90 hover:bg-emerald-600 border-2 border-emerald-400 text-white text-center space-y-2 shadow-lg"
            >
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-200" />
              <div className="text-xl font-extrabold">Correct Match (+100)</div>
              <div className="text-xs text-emerald-100">Adds +100 × 3 Judges (+300)</div>
            </button>

            <button
              type="button"
              onClick={() => setMatchWrong((w) => w + 1)}
              className="rounded-2xl p-6 bg-red-700/90 hover:bg-red-600 border-2 border-red-400 text-white text-center space-y-2 shadow-lg"
            >
              <XCircle className="w-10 h-10 mx-auto text-red-200" />
              <div className="text-xl font-extrabold">Incorrect Match (-50)</div>
              <div className="text-xs text-red-100">Deducts -50 × 3 Judges (-150)</div>
            </button>

            <div className="rounded-2xl p-6 bg-[#040D32] border-2 border-amber-400/45 flex flex-col justify-between text-center">
              <div className="text-xs uppercase font-bold text-slate-400">Live Couple Tally</div>
              <div
                className={`text-4xl font-black tabular-nums ${
                  matchPerJudge >= 0 ? 'text-amber-300' : 'text-red-300'
                }`}
              >
                {matchPerJudge >= 0 ? `+${matchPerJudge}` : matchPerJudge}
                <span className="block text-xs font-bold text-slate-300 mt-1">
                  per judge ({matchPerJudge * 3} combined)
                </span>
              </div>
              <div className="text-xs text-slate-300">
                {matchCorrect} Correct • {matchWrong} Wrong
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setMatchCorrect(0);
                setMatchWrong(0);
                setMatchMsg(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#040B27] border border-slate-600 text-xs font-bold text-slate-200"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Counter
            </button>

            <button
              type="button"
              onClick={() => void handleSubmitMatch()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-400 text-slate-950 font-extrabold text-sm shadow-lg"
            >
              <Save className="w-4 h-4" />
              Submit &amp; Sync All 3 Judges (#{matchCoupleNo})
            </button>
          </div>

          {matchErr && (
            <div className="rounded-xl p-3 bg-red-950/85 border border-red-400 text-xs text-red-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-300" />
              {matchErr}
            </div>
          )}
          {matchMsg && (
            <div className="rounded-xl p-3 bg-emerald-950/85 border border-emerald-400 text-xs text-emerald-200 font-semibold">
              {matchMsg}
            </div>
          )}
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
                    Couple #{c.srNo} {c.name ? `— ${c.name}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-w-xl mx-auto rounded-3xl p-7 bg-[#051142] border-2 border-amber-400/60 space-y-5 shadow-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase">
              <Timer className="w-4 h-4" />
              1.5-Minute Countdown • Couple #{danceCoupleNo}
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
