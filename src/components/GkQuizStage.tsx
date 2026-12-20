import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Save,
  Shuffle,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { EventState, QuizTurnRecord } from '../types/event';
import { GK_LOGIC_PAIRS, GkLogicPair } from '../data/gkLogicPairs';
import { formatMMSS, getCoupleBatchStyle } from '../lib/scoring';

interface GkQuizStageProps {
  state: EventState;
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

const GK_DURATION_MS = 60_000;
const VIDEO_START_OFFSET_SEC = 60; // Seek 2:00 heart video to 01:00 mark so visual clock counts 01:00 -> 00:00

type Verdict = 'correct' | 'incorrect' | null;

const RANDOM_POOL_MAX_NO = 22;

function pickNextGkPair(excludeNos: Set<number>): GkLogicPair | null {
  // Phase 1: Random ONLY among Sets #1-#22 (Orig Q2-Q23); never include #23+ while #1-#22 remain
  const randomCandidates = GK_LOGIC_PAIRS.filter(
    (p) => p.no <= RANDOM_POOL_MAX_NO && !excludeNos.has(p.no)
  );
  if (randomCandidates.length > 0) {
    return randomCandidates[Math.floor(Math.random() * randomCandidates.length)];
  }
  // Phase 2: Once ALL 22 random sets (#1-#22) are finished, Sets #23+ appear strictly in serial order
  const serialCandidates = GK_LOGIC_PAIRS
    .filter((p) => p.no > RANDOM_POOL_MAX_NO && !excludeNos.has(p.no))
    .sort((a, b) => a.no - b.no);
  return serialCandidates.length > 0 ? serialCandidates[0] : null;
}

export const GkQuizStage: React.FC<GkQuizStageProps> = ({
  state,
  onConsumeGkPair,
  onResetGkPool,
  onFullResetGk,
  onPostStageScore,
}) => {
  const submittedGkCoupleSet = useMemo(() => {
    const s = new Set<number>();
    for (const row of state.audienceBoard || []) {
      if (row.primaryRoundTotals?.gkQuiz !== null && row.primaryRoundTotals?.gkQuiz !== undefined) {
        s.add(row.srNo);
      }
    }
    for (const c of state.couples) {
      if (state.quizRecords?.[`gkQuiz_${c.srNo}`]) {
        s.add(c.srNo);
      }
    }
    return s;
  }, [state.audienceBoard, state.couples, state.quizRecords]);

  const availableGkCouples = useMemo(
    () => state.couples.filter((c) => !submittedGkCoupleSet.has(c.srNo)),
    [state.couples, submittedGkCoupleSet]
  );

  const [selectedCoupleNo, setSelectedCoupleNo] = useState<number>(
    () => availableGkCouples[0]?.srNo ?? state.couples[0]?.srNo ?? 1
  );

  useEffect(() => {
    if (availableGkCouples.length === 0) return;
    if (!availableGkCouples.some((c) => c.srNo === selectedCoupleNo)) {
      setSelectedCoupleNo(availableGkCouples[0].srNo);
    }
  }, [availableGkCouples, selectedCoupleNo]);

  const usedSet = useMemo(
    () => new Set<number>(state.usedGkPairNos || []),
    [state.usedGkPairNos]
  );

  // Pick random from #1-#22 first; once all 22 are used, draw #23+ serially
  const [activePairNo, setActivePairNo] = useState<number | null>(() => {
    const initial = pickNextGkPair(new Set<number>(state.usedGkPairNos || []));
    return initial ? initial.no : null;
  });

  const [gkVerdict, setGkVerdict] = useState<Verdict>(null);
  const [lgVerdict, setLgVerdict] = useState<Verdict>(null);
  const [gkRevealed, setGkRevealed] = useState(false);
  const [lgRevealed, setLgRevealed] = useState(false);

  const [timerMs, setTimerMs] = useState<number>(GK_DURATION_MS);
  const [timerPhase, setTimerPhase] = useState<'idle' | 'running' | 'paused' | 'ended'>('idle');
  const [videoCorner, setVideoCorner] = useState<'right' | 'left'>('right');
  const [videoMuted, setVideoMuted] = useState(false);

  const [showPptsModal, setShowPptsModal] = useState(false);
  const [pptFilter, setPptFilter] = useState('');
  const [confirmResetInModal, setConfirmResetInModal] = useState(false);
  const [showFullResetPrompt, setShowFullResetPrompt] = useState(false);
  const [fullResetPasscode, setFullResetPasscode] = useState('');
  const [fullResetErr, setFullResetErr] = useState<string | null>(null);
  const [isFullResetting, setIsFullResetting] = useState(false);

  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const timerMsRef = useRef<number>(GK_DURATION_MS);
  const lastTickRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastConsumedRef = useRef<number | null>(null);

  const currentPair = useMemo(
    () => (activePairNo !== null ? GK_LOGIC_PAIRS.find((p) => p.no === activePairNo) ?? null : null),
    [activePairNo]
  );
  const remainingCount = useMemo(
    () => GK_LOGIC_PAIRS.filter((p) => !usedSet.has(p.no)).length,
    [usedSet]
  );
  const randomUsedCount = useMemo(
    () => GK_LOGIC_PAIRS.filter((p) => p.no <= RANDOM_POOL_MAX_NO && usedSet.has(p.no)).length,
    [usedSet]
  );
  const randomTotalCount = useMemo(
    () => GK_LOGIC_PAIRS.filter((p) => p.no <= RANDOM_POOL_MAX_NO).length,
    []
  );
  const serialUsedCount = useMemo(
    () => GK_LOGIC_PAIRS.filter((p) => p.no > RANDOM_POOL_MAX_NO && usedSet.has(p.no)).length,
    [usedSet]
  );
  const serialTotalCount = useMemo(
    () => GK_LOGIC_PAIRS.filter((p) => p.no > RANDOM_POOL_MAX_NO).length,
    []
  );
  const hasMoreRandomAfterCurrent = useMemo(
    () =>
      GK_LOGIC_PAIRS.some(
        (p) => p.no <= RANDOM_POOL_MAX_NO && p.no !== activePairNo && !usedSet.has(p.no)
      ),
    [activePairNo, usedSet]
  );

  // Persist the drawn pair immediately on the server so leaving this panel & returning NEVER repeats it!
  useEffect(() => {
    if (activePairNo === null) {
      if (remainingCount > 0 && availableGkCouples.length > 0) {
        const fresh = pickNextGkPair(usedSet);
        if (fresh) {
          setActivePairNo(fresh.no);
          lastConsumedRef.current = fresh.no;
          void onConsumeGkPair(fresh.no);
        }
      }
      return;
    }
    if (lastConsumedRef.current === activePairNo) return;
    lastConsumedRef.current = activePairNo;
    if (!usedSet.has(activePairNo)) {
      void onConsumeGkPair(activePairNo);
    }
  }, [activePairNo, remainingCount, availableGkCouples.length, usedSet, onConsumeGkPair]);

  const coupleBatch = getCoupleBatchStyle(selectedCoupleNo);
  const existingRecord = state.quizRecords?.[`gkQuiz_${selectedCoupleNo}`];

  const resetRoundUiState = useCallback(() => {
    setGkVerdict(null);
    setLgVerdict(null);
    setGkRevealed(false);
    setLgRevealed(false);
    setSubmitMsg(null);
    setSubmitErr(null);
    setTimerPhase('idle');
    setTimerMs(GK_DURATION_MS);
    timerMsRef.current = GK_DURATION_MS;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = VIDEO_START_OFFSET_SEC;
    }
  }, []);

  const drawNextRandomUnused = useCallback(() => {
    const exclude = new Set<number>(state.usedGkPairNos || []);
    if (activePairNo !== null) exclude.add(activePairNo);
    const next = pickNextGkPair(exclude);
    resetRoundUiState();
    setActivePairNo(next ? next.no : null);
    if (next) {
      lastConsumedRef.current = next.no;
      void onConsumeGkPair(next.no);
    }
  }, [state.usedGkPairNos, activePairNo, resetRoundUiState, onConsumeGkPair]);

  const handleSelectCouple = (srNo: number) => {
    setSelectedCoupleNo(srNo);
    drawNextRandomUnused();
  };

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = videoMuted;
  }, [videoMuted]);

  useEffect(() => {
    return () => {
      try {
        videoRef.current?.pause();
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    if (timerPhase !== 'running') {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.max(0, now - (lastTickRef.current ?? now));
      lastTickRef.current = now;
      const next = Math.max(0, timerMsRef.current - delta);
      timerMsRef.current = next;
      setTimerMs(next);
      if (next <= 0) {
        setTimerPhase('ended');
        if (videoRef.current) videoRef.current.pause();
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [timerPhase]);

  const handleStartTimer = async () => {
    if (timerPhase === 'ended' || timerMsRef.current <= 0) {
      timerMsRef.current = GK_DURATION_MS;
      setTimerMs(GK_DURATION_MS);
      if (videoRef.current) videoRef.current.currentTime = VIDEO_START_OFFSET_SEC;
    }
    setTimerPhase('running');
    const v = videoRef.current;
    if (v) {
      const targetSec =
        VIDEO_START_OFFSET_SEC + Math.max(0, (GK_DURATION_MS - timerMsRef.current) / 1000);
      if (Math.abs(v.currentTime - targetSec) > 0.6) {
        v.currentTime = targetSec;
      }
      try {
        v.muted = videoMuted;
        await v.play();
      } catch {
        try {
          v.muted = true;
          setVideoMuted(true);
          await v.play();
        } catch {
          // Autoplay policy fallback — timer still runs reliably
        }
      }
    }
  };

  const handlePauseTimer = () => {
    setTimerPhase('paused');
    if (videoRef.current) videoRef.current.pause();
  };

  const handleResetTimer = () => {
    setTimerPhase('idle');
    setTimerMs(GK_DURATION_MS);
    timerMsRef.current = GK_DURATION_MS;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = VIDEO_START_OFFSET_SEC;
    }
  };

  const handleResetPoolNow = async () => {
    await onResetGkPool();
    setConfirmResetInModal(false);
    lastConsumedRef.current = null;
    resetRoundUiState();
    const fresh = pickNextGkPair(new Set<number>());
    if (fresh) {
      setActivePairNo(fresh.no);
      lastConsumedRef.current = fresh.no;
      void onConsumeGkPair(fresh.no);
    } else {
      setActivePairNo(null);
    }
  };

  const handleConfirmFullResetNow = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFullResetErr(null);
    if (!fullResetPasscode.trim()) {
      setFullResetErr('Please enter the Admin password to reset GK scores & pool.');
      return;
    }
    setIsFullResetting(true);
    const res = await onFullResetGk(fullResetPasscode);
    setIsFullResetting(false);
    if (!res.ok) {
      setFullResetErr(res.error || 'Incorrect password.');
      return;
    }
    setShowFullResetPrompt(false);
    setConfirmResetInModal(false);
    setFullResetPasscode('');
    setFullResetErr(null);
    lastConsumedRef.current = null;
    resetRoundUiState();
    setSelectedCoupleNo(state.couples[0]?.srNo ?? 1);
    const fresh = pickNextGkPair(new Set<number>());
    if (fresh) {
      setActivePairNo(fresh.no);
      lastConsumedRef.current = fresh.no;
      void onConsumeGkPair(fresh.no);
    } else {
      setActivePairNo(null);
    }
    setSubmitMsg('GK Quiz Pool + All GK Couple Scores reset cleanly (all other rounds untouched).');
  };

  const gkDeltaPerJudge = gkVerdict === 'correct' ? 100 : 0;
  const lgDeltaPerJudge = lgVerdict === 'correct' ? 100 : 0;
  const perJudgeScore = gkDeltaPerJudge + lgDeltaPerJudge;
  const totalCombinedScore = perJudgeScore * 3;
  const correctCount =
    (gkVerdict === 'correct' ? 1 : 0) + (lgVerdict === 'correct' ? 1 : 0);
  const wrongCount =
    (gkVerdict === 'incorrect' ? 1 : 0) + (lgVerdict === 'incorrect' ? 1 : 0);

  const secLeft = Math.ceil(timerMs / 1000);
  const timerPct = Math.max(0, Math.min(100, (timerMs / GK_DURATION_MS) * 100));

  const handleSubmitScore = async () => {
    setSubmitMsg(null);
    setSubmitErr(null);
    if (submittedGkCoupleSet.has(selectedCoupleNo)) {
      setSubmitErr(
        `Couple #${selectedCoupleNo} GK Quiz is already submitted and hidden. Use Full Reset (Pool + GK Scores) with password to make GK brand new.`
      );
      return;
    }
    if (gkVerdict === null && lgVerdict === null) {
      setSubmitErr(
        'Please select Correct (+100 × 3 = +300) or Incorrect (0) for GK or Logic before submitting.'
      );
      return;
    }
    const questionsAttempted = (gkVerdict !== null ? 1 : 0) + (lgVerdict !== null ? 1 : 0);
    setIsSubmitting(true);
    const savedCouple = selectedCoupleNo;
    const res = await onPostStageScore({
      roundId: 'gkQuiz',
      coupleNo: savedCouple,
      perJudgeScore,
      addUsedGkPairNos: activePairNo !== null ? [activePairNo] : [],
      turnRecord: {
        coupleNo: savedCouple,
        roundId: 'gkQuiz',
        questionsAttempted,
        correctCount,
        wrongCount,
        skippedCount: 0,
        timedOutCount: 0,
        perJudgeDelta: perJudgeScore,
        combinedDelta: totalCombinedScore,
        syncedToJudges: true,
        updatedAt: new Date().toISOString(),
      },
    });
    setIsSubmitting(false);
    if (!res.ok) {
      setSubmitErr(res.error || 'Could not submit GK + Logic score.');
      return;
    }
    drawNextRandomUnused();
    setSubmitMsg(
      `Saved & Locked Couple #${savedCouple}: +${perJudgeScore} each judge (+${totalCombinedScore} Total). Couple #${savedCouple} is now removed from GK list.`
    );
  };

  const handleNextCouple = () => {
    if (availableGkCouples.length === 0) return;
    const idx = availableGkCouples.findIndex((c) => c.srNo === selectedCoupleNo);
    const nextSr =
      idx >= 0 && idx + 1 < availableGkCouples.length
        ? availableGkCouples[idx + 1].srNo
        : availableGkCouples[0].srNo;
    setSelectedCoupleNo(nextSr);
    drawNextRandomUnused();
  };

  const filteredPpts = useMemo(() => {
    const q = pptFilter.trim().toLowerCase();
    if (!q) return GK_LOGIC_PAIRS;
    return GK_LOGIC_PAIRS.filter(
      (p) =>
        String(p.no).includes(q) ||
        p.gkQuestion.toLowerCase().includes(q) ||
        p.logicQuestion.toLowerCase().includes(q)
    );
  }, [pptFilter]);

  const timerWidget = (
    <div
      className={`space-y-3 ${
        videoCorner === 'left' ? 'lg:order-1' : 'lg:order-2'
      }`}
    >
      <div className="rounded-2xl p-3 bg-[#09080E] border-2 border-amber-400/55 shadow-[0_0_24px_rgba(234,179,8,0.18)] space-y-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1 font-extrabold text-amber-300">
            <Heart className="w-3.5 h-3.5 text-amber-400 fill-amber-400/35" />
            LED Heart Timer (1:00)
          </span>
          <button
            type="button"
            onClick={() => setVideoMuted((m) => !m)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#14121D] border border-amber-400/35 text-amber-100 text-[10px] font-bold"
          >
            {videoMuted ? (
              <VolumeX className="w-3 h-3 text-red-300" />
            ) : (
              <Volume2 className="w-3 h-3 text-emerald-300" />
            )}
            {videoMuted ? 'Muted' : 'Sound'}
          </button>
        </div>

        <div className="relative rounded-xl overflow-hidden bg-black aspect-[5/4] border border-amber-400/40">
          <video
            ref={videoRef}
            src="/media/mr_and_mrs_jsg_2min_10x8.mp4"
            playsInline
            preload="auto"
            onLoadedMetadata={() => {
              if (videoRef.current && videoRef.current.currentTime < VIDEO_START_OFFSET_SEC) {
                videoRef.current.currentTime = VIDEO_START_OFFSET_SEC;
              }
            }}
            className="w-full h-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(0,0,0,0.72)]" />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-amber-200/80">
              <Timer className="w-3.5 h-3.5" />
              1-Min Clock
            </span>
            <span
              className={`font-display text-2xl font-black tabular-nums ${
                timerPhase === 'ended' || secLeft <= 10
                  ? 'text-red-400'
                  : secLeft <= 20
                  ? 'text-orange-300'
                  : 'text-amber-300'
              }`}
            >
              {timerPhase === 'ended' ? 'TIME UP' : formatMMSS(secLeft)}
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-black border border-amber-400/40 overflow-hidden p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-100 ${
                timerPhase === 'ended' || secLeft <= 10
                  ? 'bg-red-500'
                  : secLeft <= 20
                  ? 'bg-orange-400'
                  : 'bg-gradient-to-r from-amber-500 to-yellow-300'
              }`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {timerPhase !== 'running' ? (
            <button
              type="button"
              onClick={handleStartTimer}
              className="col-span-2 inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold text-xs shadow hover:brightness-105"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {timerPhase === 'paused' ? 'Resume' : 'Start 1-Min'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePauseTimer}
              className="col-span-2 inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-200 font-extrabold text-xs"
            >
              <Pause className="w-3.5 h-3.5" />
              Pause
            </button>
          )}
          <button
            type="button"
            onClick={handleResetTimer}
            className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-[#16141F] border border-amber-400/35 text-amber-100 font-bold text-xs hover:border-amber-400"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Live 3-Judge Scoring Summary */}
      <div className="rounded-2xl p-3.5 bg-[#09080E] border border-amber-400/45 space-y-2 text-xs">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5" />
          Judge Marking Rule
        </div>
        <div className="text-[11px] text-amber-100/90 leading-snug">
          Each <strong>Correct</strong> = <strong>+100 × 3 Judges = +300</strong>.
          <br />
          Each <strong>Incorrect</strong> = <strong>0 (No Minus)</strong>.
        </div>
        <div className="pt-2 border-t border-amber-400/20 space-y-1 tabular-nums">
          <div className="flex justify-between text-slate-300">
            <span>Judge 1 (Mansvi):</span>
            <strong className="text-amber-300">+{perJudgeScore}</strong>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Judge 2 (Kamlesh):</span>
            <strong className="text-amber-300">+{perJudgeScore}</strong>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Judge 3 (Manesh):</span>
            <strong className="text-amber-300">+{perJudgeScore}</strong>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-amber-400/25 text-sm font-black">
            <span className="text-white">Total Added:</span>
            <span className="text-emerald-300">+{totalCombinedScore}</span>
          </div>
        </div>
      </div>

      {/* Pool Lock Status Card */}
      <div className="rounded-xl p-2.5 bg-[#09080E] border border-amber-400/35 text-[11px] space-y-1">
        <div className="flex items-center justify-between font-bold text-amber-200">
          <span>Pool: {usedSet.size} / {GK_LOGIC_PAIRS.length} Asked</span>
          <span className="text-emerald-300">{remainingCount} Left</span>
        </div>
        <div className="flex items-center justify-between text-[10px] text-amber-100/85 font-semibold">
          <span>Random (#1–22): {randomUsedCount}/{randomTotalCount}</span>
          <span>Serial (#23+): {serialUsedCount}/{serialTotalCount}</span>
        </div>
        <div className="text-[10px] text-slate-400">
          #1–#22 draw randomly first; after all 22 finish, #23 onwards run in serial order.
        </div>
      </div>
    </div>
  );

  const questionsColumn = (
    <div
      className={`space-y-4 ${
        videoCorner === 'left' ? 'lg:order-2' : 'lg:order-1'
      }`}
    >
      {availableGkCouples.length === 0 ? (
        <div className="rounded-2xl p-8 bg-[#0B0A12] border-2 border-emerald-400/65 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
          <h3 className="text-xl font-extrabold text-[#FFE882]">
            All {state.couples.length} Couples Have Completed GK + Logic Quiz!
          </h3>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            Every couple&apos;s GK answer is submitted and locked so nobody can appear twice. To make GK brand new (keeping all other rounds intact), click <strong>Full Reset (Pool + GK Scores)</strong> and enter the Admin password.
          </p>
          <button
            type="button"
            onClick={() => {
              setShowFullResetPrompt(true);
              setFullResetErr(null);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 text-white font-extrabold text-sm shadow"
          >
            <RotateCcw className="w-4 h-4" />
            Full Reset (Pool + GK Scores)
          </button>
        </div>
      ) : !currentPair ? (
        <div className="rounded-2xl p-8 bg-[#0B0A12] border-2 border-amber-400/70 text-center space-y-4">
          <Sparkles className="w-10 h-10 text-amber-400 mx-auto" />
          <h3 className="text-xl font-extrabold text-[#FFE882]">
            All {GK_LOGIC_PAIRS.length} GK + Logic Question Sets Have Been Asked!
          </h3>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            Zero-repeat protection prevented showing any previous question again. Click{' '}
            <strong>Reset the Pool</strong> to start a fresh randomized cycle.
          </p>
          <button
            type="button"
            onClick={() => void handleResetPoolNow()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm shadow"
          >
            <RotateCcw className="w-4 h-4" />
            Reset the Pool (0 / {GK_LOGIC_PAIRS.length})
          </button>
        </div>
      ) : (
        <>
          {/* PART A: GOLMAAL GK */}
          <div className="rounded-2xl p-4 bg-[#0B0A12] border-2 border-amber-400/70 shadow-[0_0_25px_rgba(234,179,8,0.12)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[11px] font-extrabold uppercase tracking-wide">
                Part A • Golmaal GK (+100 × 3 = +300)
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#181625] border border-amber-400/30 text-[10px] font-bold text-amber-300">
                  {currentPair.no <= RANDOM_POOL_MAX_NO
                    ? `Random Set #${currentPair.no} (Orig Q${currentPair.origQNo} • 1-to-1)`
                    : `Serial Set #${currentPair.no} (Orig Q${currentPair.origQNo} • Serial #23+)`}
                </span>
                <button
                  type="button"
                  onClick={() => setGkRevealed((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#171522] border border-amber-400/45 text-amber-200 text-xs font-bold hover:border-amber-300"
                >
                  {gkRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {gkRevealed ? 'Hide GK Answer' : 'Reveal GK Answer'}
                </button>
              </div>
            </div>

            <h3 className="text-base sm:text-lg font-extrabold text-[#FFF6CC] leading-snug">
              {currentPair.gkQuestion}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => {
                const isCorrect = idx === currentPair.gkCorrectIndex;
                const highlight = gkRevealed && isCorrect;
                return (
                  <div
                    key={`${currentPair.no}-gk-${letter}`}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-2 ${
                      highlight
                        ? 'bg-emerald-900/90 border-emerald-400 text-emerald-50 shadow'
                        : 'bg-[#13121E] border-amber-500/40 text-amber-100'
                    }`}
                  >
                    <span>
                      <strong className={highlight ? 'text-emerald-300 mr-1.5' : 'text-amber-400 mr-1.5'}>
                        [ {letter} ]
                      </strong>
                      {currentPair.gkOptions[idx]}
                    </span>
                    {highlight && <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />}
                  </div>
                );
              })}
            </div>

            {gkRevealed && (
              <div className="rounded-xl px-3.5 py-2 bg-emerald-950/90 border border-emerald-400/70 text-emerald-100 text-xs sm:text-sm font-extrabold text-center">
                ✓ GK Answer: {currentPair.gkAnswerLabel}
              </div>
            )}

            <div className="pt-2 border-t border-amber-400/20 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase text-amber-200/80">
                Judge Decision (GK):
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGkVerdict('correct');
                    setGkRevealed(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition ${
                    gkVerdict === 'correct'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg shadow-emerald-500/25'
                      : 'bg-[#12171A] border-emerald-500/50 text-emerald-200 hover:bg-emerald-600/30'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Correct (+100 × 3 = +300)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGkVerdict('incorrect');
                    setGkRevealed(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition ${
                    gkVerdict === 'incorrect'
                      ? 'bg-red-600 text-white border-red-200 shadow-lg shadow-red-600/25'
                      : 'bg-[#1B1214] border-red-500/50 text-red-200 hover:bg-red-600/30'
                  }`}
                >
                  <XCircle className="w-4 h-4" />
                  Incorrect (0)
                </button>
              </div>
            </div>
          </div>

          {/* PART B: LAJAWAAB LOGIC */}
          <div className="rounded-2xl p-4 bg-[#0B0A12] border-2 border-amber-500/75 shadow-[0_0_25px_rgba(245,158,11,0.12)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-400 text-slate-950 text-[11px] font-extrabold uppercase tracking-wide">
                Part B • Lajawaab Logic (+100 × 3 = +300)
              </span>
              <button
                type="button"
                onClick={() => setLgRevealed((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#171522] border border-amber-400/45 text-amber-200 text-xs font-bold hover:border-amber-300"
              >
                {lgRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {lgRevealed ? 'Hide Logic Answer' : 'Reveal Logic Answer'}
              </button>
            </div>

            <p className="text-sm sm:text-base font-extrabold text-[#FFF6CC] leading-relaxed whitespace-pre-line">
              {currentPair.logicQuestion}
            </p>

            {currentPair.logicOptions && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => (
                  <div
                    key={`${currentPair.no}-lg-${letter}`}
                    className="px-3 py-2 rounded-xl bg-[#13121E] border border-amber-500/40 text-amber-100 text-xs font-bold text-center"
                  >
                    <strong className="text-amber-400 mr-1">[{letter}]</strong>
                    {currentPair.logicOptions?.[idx]}
                  </div>
                ))}
              </div>
            )}

            {lgRevealed && (
              <div className="rounded-xl px-3.5 py-2 bg-emerald-950/90 border border-emerald-400/70 text-emerald-100 text-xs sm:text-sm font-extrabold text-center">
                ✓ Logic Answer: {currentPair.logicAnswerLabel}
              </div>
            )}

            <div className="pt-2 border-t border-amber-400/20 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase text-amber-200/80">
                Judge Decision (Logic):
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLgVerdict('correct');
                    setLgRevealed(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition ${
                    lgVerdict === 'correct'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg shadow-emerald-500/25'
                      : 'bg-[#12171A] border-emerald-500/50 text-emerald-200 hover:bg-emerald-600/30'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Correct (+100 × 3 = +300)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLgVerdict('incorrect');
                    setLgRevealed(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition ${
                    lgVerdict === 'incorrect'
                      ? 'bg-red-600 text-white border-red-200 shadow-lg shadow-red-600/25'
                      : 'bg-[#1B1214] border-red-500/50 text-red-200 hover:bg-red-600/30'
                  }`}
                >
                  <XCircle className="w-4 h-4" />
                  Incorrect (0)
                </button>
              </div>
            </div>
          </div>

          {submitErr && (
            <div className="rounded-xl p-3 bg-red-950/90 border border-red-400 text-xs text-red-100 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-300 shrink-0" />
              {submitErr}
            </div>
          )}
          {submitMsg && (
            <div className="rounded-xl p-3 bg-emerald-950/90 border border-emerald-400 text-xs text-emerald-200 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              {submitMsg}
            </div>
          )}

          {/* Submit Score Bar */}
          <div className="rounded-2xl p-3.5 bg-[#09080E] border border-amber-400/50 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-200">
              <div>
                Couple <strong className="text-amber-300">#{selectedCoupleNo}</strong> • GK:{' '}
                <strong className={gkVerdict === 'correct' ? 'text-emerald-300' : gkVerdict === 'incorrect' ? 'text-red-300' : 'text-slate-400'}>
                  {gkVerdict === 'correct' ? '+100/j' : gkVerdict === 'incorrect' ? '0' : 'Pending'}
                </strong>{' '}
                • Logic:{' '}
                <strong className={lgVerdict === 'correct' ? 'text-emerald-300' : lgVerdict === 'incorrect' ? 'text-red-300' : 'text-slate-400'}>
                  {lgVerdict === 'correct' ? '+100/j' : lgVerdict === 'incorrect' ? '0' : 'Pending'}
                </strong>
              </div>
              {existingRecord && (
                <div className="text-[11px] text-emerald-300 font-semibold mt-0.5">
                  Already synced earlier: +{existingRecord.perJudgeDelta}/j (+{existingRecord.combinedDelta} total)
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleSubmitScore()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {isSubmitting
                  ? 'Saving...'
                  : `Submit +${perJudgeScore}/j (+${totalCombinedScore} Total)`}
              </button>

              <button
                type="button"
                onClick={drawNextRandomUnused}
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-[#161422] border border-sky-400/50 text-sky-200 font-bold text-xs hover:bg-sky-400 hover:text-slate-950 transition"
              >
                <Shuffle className="w-3.5 h-3.5" />
                {hasMoreRandomAfterCurrent ? 'Next Random Q' : 'Next Serial Q (#23+)'}
              </button>

              <button
                type="button"
                onClick={handleNextCouple}
                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-[#161422] border border-amber-400/50 text-amber-200 font-bold text-xs hover:bg-amber-400 hover:text-slate-950 transition"
              >
                Next Couple
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <section
      className="rounded-2xl p-4 sm:p-5 space-y-4 border-2 border-amber-400/65 shadow-[0_0_40px_rgba(212,175,55,0.16)]"
      style={{
        background:
          'radial-gradient(circle at 12% 10%, rgba(245,178,36,0.16), transparent 36%), radial-gradient(circle at 88% 12%, rgba(253,224,71,0.14), transparent 34%), radial-gradient(circle at 85% 92%, rgba(217,119,6,0.14), transparent 36%), #050509',
      }}
    >
      {/* Top Golden Sparkles Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-amber-400/25 pb-3.5">
        <div>
          <div className="inline-flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Golmaal GK + Lajawaab Logic
            </span>
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[10px]">
              Always Open
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 text-[10px] inline-flex items-center gap-1">
              <Shuffle className="w-3 h-3" /> Random #1–22 → Serial #23+ • Zero-Repeat
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#FFE882] mt-1">
            {availableGkCouples.length === 0
              ? 'Combined GK & Logic Quiz — All 23 Couples Submitted'
              : `Combined GK & Logic Quiz — Couple #${selectedCoupleNo} (${availableGkCouples.length} Remaining)`}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableGkCouples.length > 0 && (
            <select
              value={selectedCoupleNo}
              onChange={(e) => handleSelectCouple(Number(e.target.value))}
              className={`px-3 py-2 rounded-xl bg-[#0D0C14] border-2 text-xs sm:text-sm font-extrabold text-white ${coupleBatch.cardBorderClass}`}
            >
              {availableGkCouples.map((c) => (
                <option key={c.srNo} value={c.srNo}>
                  Couple #{c.srNo} {c.name ? `— ${c.name}` : ''}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => {
              setShowFullResetPrompt(true);
              setFullResetErr(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-950/80 border border-red-400/60 text-xs font-extrabold text-red-200 hover:bg-red-600 hover:text-white transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Full Reset (Pool + GK Scores)
          </button>

          <button
            type="button"
            onClick={() => setShowPptsModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D0C14] border border-amber-400/55 text-xs font-extrabold text-amber-200 hover:bg-amber-400 hover:text-slate-950 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            PPTs ({remainingCount} Left)
          </button>

          <button
            type="button"
            onClick={() => setVideoCorner((c) => (c === 'right' ? 'left' : 'right'))}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#0D0C14] border border-amber-400/35 text-xs font-bold text-amber-100 hover:border-amber-300"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-300" />
            Timer: {videoCorner === 'right' ? 'Right' : 'Left'}
          </button>
        </div>
      </div>

      {/* Main Split Stage Area (CSS order preserves mounted <video> when swapping corner!) */}
      <div
        className={`grid grid-cols-1 gap-4 items-start ${
          videoCorner === 'right'
            ? 'lg:grid-cols-[1fr_270px]'
            : 'lg:grid-cols-[270px_1fr]'
        }`}
      >
        {questionsColumn}
        {timerWidget}
      </div>

      {/* PPTs Modal — View-Only Asked vs Available Tracker + Reset the Pool */}
      {showPptsModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="rounded-2xl bg-[#07060C] w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden border-2 border-amber-400 shadow-2xl">
            <div className="p-4 border-b border-amber-400/25 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-[#FFE882] text-base flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-400" />
                  GK + Logic PPTs Pool ({remainingCount} Available • {usedSet.size} Asked)
                </h3>
                <p className="text-xs text-slate-300">
                  Sets #1–#22 draw randomly first; once all 22 are asked, Sets #23–#26 appear strictly in serial order until Reset the Pool.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!confirmResetInModal ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetInModal(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Pool Only
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleResetPoolNow()}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-extrabold"
                    >
                      Confirm Pool Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetInModal(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowFullResetPrompt(true);
                    setFullResetErr(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-950 border border-red-400/60 text-red-200 text-xs font-extrabold hover:bg-red-600 hover:text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Full Reset (+ Scores)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPptsModal(false);
                    setConfirmResetInModal(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="p-3 border-b border-amber-400/20">
              <input
                type="text"
                value={pptFilter}
                onChange={(e) => setPptFilter(e.target.value)}
                placeholder="Search set number, GK question, or Logic puzzle..."
                className="w-full px-3 py-2 rounded-lg bg-[#0D0C14] border border-amber-400/35 text-sm text-white placeholder:text-slate-400"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filteredPpts.map((p) => {
                const isAsked = usedSet.has(p.no);
                const isCurrent = activePairNo === p.no;
                return (
                  <div
                    key={p.no}
                    className={`p-3 rounded-xl border ${
                      isAsked
                        ? 'bg-[#120B0D]/80 border-red-500/30 opacity-75'
                        : 'bg-[#0D0C16] border-amber-400/35'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-extrabold text-amber-300">
                        Set #{p.no} (Orig Q{p.origQNo} GK + Q{p.origQNo} Logic)
                        {p.no > RANDOM_POOL_MAX_NO && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/45 text-amber-200 text-[10px]">
                            SERIAL #23+
                          </span>
                        )}
                        {isCurrent && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-sky-500/25 border border-sky-400/50 text-sky-200 text-[10px]">
                            ON SCREEN
                          </span>
                        )}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isAsked
                            ? 'bg-red-950 text-red-300 border border-red-400/40'
                            : 'bg-emerald-950 text-emerald-300 border border-emerald-400/40'
                        }`}
                      >
                        {isAsked ? 'ASKED — LOCKED' : 'NOT ASKED'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#FFF6CC]">GK: {p.gkQuestion}</div>
                    <div className="text-xs text-amber-100/80 mt-0.5 line-clamp-2">
                      Logic: {p.logicQuestion}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* Password-Protected Full GK Reset Modal (Clears GK Pool + All GK Scores ONLY) */}
      {showFullResetPrompt && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleConfirmFullResetNow(e)}
            className="rounded-2xl bg-[#07060C] w-full max-w-md p-5 border-2 border-red-400/75 shadow-2xl space-y-4"
          >
            <div>
              <h3 className="font-bold text-red-300 text-base flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                Full Reset GK Quiz (Pool + GK Scores)
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Clears the GK + Logic asked question pool AND resets all members&apos; GK Quiz scores to make GK brand new. All other rounds (Ramp Walk, Intro, Talent, Couple Games, Grand Finale) stay untouched.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase text-amber-300">
                Enter Admin Password to Confirm
              </label>
              <input
                type="password"
                autoFocus
                value={fullResetPasscode}
                onChange={(e) => setFullResetPasscode(e.target.value)}
                placeholder="Admin password..."
                className="w-full px-3 py-2 rounded-lg bg-[#0D0C16] border border-amber-400/50 text-sm text-white"
              />
              {fullResetErr && (
                <div className="text-xs font-bold text-red-300">{fullResetErr}</div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowFullResetPrompt(false);
                  setFullResetPasscode('');
                  setFullResetErr(null);
                }}
                className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isFullResetting}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-extrabold disabled:opacity-60"
              >
                {isFullResetting ? 'Resetting...' : 'Verify & Full Reset GK'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
