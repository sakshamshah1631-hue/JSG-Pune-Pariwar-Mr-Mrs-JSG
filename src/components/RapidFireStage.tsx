import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  HelpCircle,
  Lock,
  MonitorSmartphone,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  EventState,
  QuizTurnRecord,
  RapidFireLiveState,
  RapidFireTurnEntry,
} from '../types/event';
import { QUIZ_QUESTIONS, QuizQuestion } from '../data/quizQuestions';
import {
  formatMMSS,
  getEligibleCouplesForRound,
  getFinaleCoupleDisplayName,
} from '../lib/scoring';
import {
  apiFetchRapidFireLive,
  apiSyncRapidFireLive,
  getClientDeviceId,
  getSavedAuthToken,
} from '../lib/syncClient';

interface RapidFireStageProps {
  state: EventState;
  onConsumeQuestion: (questionId: number) => Promise<void>;
  onFullResetRapidFire?: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onPostRapidFireScore: (
    coupleNo: number,
    perJudgeScore: number,
    turnRecord: QuizTurnRecord,
    usedQuestionIds: number[]
  ) => Promise<{ ok: boolean; error?: string }>;
}

const TOTAL_TURN_MS = 120_000;
const PER_QUESTION_MS = 30_000;
const MAX_QUESTIONS_PER_TURN = 10;
const MAX_SKIPS_PER_TURN = 2;
const CORRECT_PER_JUDGE = 100;
const WRONG_PER_JUDGE = -50;

const CATEGORY_LABEL: Record<QuizQuestion['category'], string> = {
  FED: 'JSGIF Federation',
  CONST: 'JSG Constitution',
  MH_PUNE: 'Maharashtra & Pune',
  WORDS: 'JSG Words & Motto',
};

export const RapidFireStage: React.FC<RapidFireStageProps> = ({
  state,
  onConsumeQuestion,
  onFullResetRapidFire,
  onPostRapidFireScore,
}) => {
  const clientId = useMemo(() => getClientDeviceId(), []);
  const eligibleCouples = useMemo(
    () => getEligibleCouplesForRound(state, 'rapidFire'),
    [state]
  );

  const usedSet = useMemo(
    () => new Set<number>(state.usedQuizQuestionIds || []),
    [state.usedQuizQuestionIds]
  );

  const firstUnusedIdx = useMemo(
    () => QUIZ_QUESTIONS.findIndex((q) => !usedSet.has(q.id)),
    [usedSet]
  );

  const [selectedCoupleNo, setSelectedCoupleNo] = useState<number>(
    () => eligibleCouples[0]?.srNo ?? 1
  );
  const [videoCorner, setVideoCorner] = useState<'right' | 'left'>('right');
  const [videoMuted, setVideoMuted] = useState<boolean>(false);

  const [roundPhase, setRoundPhase] = useState<'idle' | 'active' | 'paused' | 'finished'>('idle');
  const [finishReason, setFinishReason] = useState<'max10' | 'time2min' | 'poolExhausted' | null>(
    null
  );
  const [turnRemainingMs, setTurnRemainingMs] = useState<number>(TOTAL_TURN_MS);
  const [qRemainingMs, setQRemainingMs] = useState<number>(PER_QUESTION_MS);

  const [currentQuestionIdx, setCurrentQuestionIdx] = useState<number>(() => {
    const unused = QUIZ_QUESTIONS.map((q, idx) => ({ q, idx })).filter(
      ({ q }) => !usedSet.has(q.id)
    );
    if (unused.length === 0) return 0;
    return unused[Math.floor(Math.random() * unused.length)].idx;
  });
  const [answeredCurrent, setAnsweredCurrent] = useState<boolean>(false);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [timedOutCurrent, setTimedOutCurrent] = useState<boolean>(false);
  const [turnEntries, setTurnEntries] = useState<RapidFireTurnEntry[]>([]);
  const [turnSubmitted, setTurnSubmitted] = useState<boolean>(false);
  const [savedNotification, setSavedNotification] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [showBankModal, setShowBankModal] = useState<boolean>(false);
  const [bankFilter, setBankFilter] = useState<string>('');
  const [showFullResetPrompt, setShowFullResetPrompt] = useState<boolean>(false);
  const [fullResetPasscode, setFullResetPasscode] = useState<string>('');
  const [fullResetErr, setFullResetErr] = useState<string | null>(null);
  const [isFullResetting, setIsFullResetting] = useState<boolean>(false);
  const [mirrorNotice, setMirrorNotice] = useState<string | null>(null);
  const [mirrorConnected, setMirrorConnected] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const bankScrollRef = useRef<HTMLDivElement | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const lastVideoSyncAtRef = useRef<number>(0);
  const lastSyncVersionRef = useRef<number>(0);
  const suppressScrollPushRef = useRef<boolean>(false);
  const scrollThrottleTimerRef = useRef<number | null>(null);
  const lastSentScrollPctRef = useRef<number>(-1);

  const phaseRef = useRef(roundPhase);
  phaseRef.current = roundPhase;
  const answeredRef = useRef(answeredCurrent);
  answeredRef.current = answeredCurrent;
  const turnMsRef = useRef(turnRemainingMs);
  turnMsRef.current = turnRemainingMs;
  const qMsRef = useRef(qRemainingMs);
  qMsRef.current = qRemainingMs;
  const entriesRef = useRef(turnEntries);
  entriesRef.current = turnEntries;
  const currentQRef = useRef<QuizQuestion | null>(
    firstUnusedIdx === -1 && roundPhase === 'idle'
      ? null
      : QUIZ_QUESTIONS[currentQuestionIdx] || null
  );
  currentQRef.current =
    firstUnusedIdx === -1 && turnEntries.length === 0
      ? null
      : QUIZ_QUESTIONS[currentQuestionIdx] || null;

  const currentQuestion = currentQRef.current;
  const poolExhausted = firstUnusedIdx === -1 && roundPhase === 'idle';

  const safePlayVideo = useCallback(
    async (seekSec?: number) => {
      const v = videoRef.current;
      if (!v) return;
      try {
        if (typeof seekSec === 'number') v.currentTime = seekSec;
        v.muted = videoMuted;
        await v.play();
      } catch {
        try {
          v.muted = true;
          setVideoMuted(true);
          await v.play();
        } catch {
          // ignore
        }
      }
    },
    [videoMuted]
  );

  const safePauseVideo = useCallback(() => {
    try {
      videoRef.current?.pause();
    } catch {
      // ignore
    }
  }, []);

  // Push Rapid Fire state change ONLY to authenticated 2nd Admin Rapid Fire device
  const pushLiveMirror = useCallback(
    async (overrides: Partial<RapidFireLiveState>, actionLabel: string) => {
      const payload: Partial<RapidFireLiveState> = {
        originClientId: clientId,
        selectedCoupleNo,
        roundPhase,
        finishReason,
        turnRemainingMs: turnMsRef.current,
        qRemainingMs: qMsRef.current,
        currentQuestionId: currentQRef.current?.id ?? null,
        answeredCurrent,
        selectedOptionIdx,
        timedOutCurrent,
        turnEntries,
        turnSubmitted,
        videoCorner,
        shuffleDraw: true,
        lastActionLabel: actionLabel,
        lastActionAtMs: Date.now(),
        ...overrides,
      };
      await apiSyncRapidFireLive(payload);
    },
    [
      clientId,
      selectedCoupleNo,
      roundPhase,
      finishReason,
      answeredCurrent,
      selectedOptionIdx,
      timedOutCurrent,
      turnEntries,
      turnSubmitted,
      videoCorner,
    ]
  );

  const applyIncomingMirror = useCallback(
    (incoming: RapidFireLiveState, isInitialHydration = false) => {
      if (!incoming) return;
      if (incoming.syncVersion <= lastSyncVersionRef.current && !isInitialHydration) return;
      lastSyncVersionRef.current = incoming.syncVersion;

      // Ignore own echo
      if (incoming.originClientId === clientId && !isInitialHydration) return;

      const elapsedSincePushMs =
        incoming.roundPhase === 'active'
          ? Math.max(0, Date.now() - (incoming.serverNowMs || Date.now()))
          : 0;
      const syncedTurnMs = Math.max(0, incoming.turnRemainingMs - elapsedSincePushMs);
      const syncedQMs =
        incoming.roundPhase === 'active' && !incoming.answeredCurrent
          ? Math.max(0, incoming.qRemainingMs - elapsedSincePushMs)
          : incoming.qRemainingMs;

      setSelectedCoupleNo(incoming.selectedCoupleNo);
      setRoundPhase(incoming.roundPhase);
      phaseRef.current = incoming.roundPhase;
      setFinishReason(incoming.finishReason);
      setTurnRemainingMs(syncedTurnMs);
      turnMsRef.current = syncedTurnMs;
      setQRemainingMs(syncedQMs);
      qMsRef.current = syncedQMs;
      setAnsweredCurrent(incoming.answeredCurrent);
      answeredRef.current = incoming.answeredCurrent;
      setSelectedOptionIdx(incoming.selectedOptionIdx);
      setTimedOutCurrent(incoming.timedOutCurrent);
      setTurnEntries(Array.isArray(incoming.turnEntries) ? incoming.turnEntries : []);
      entriesRef.current = Array.isArray(incoming.turnEntries) ? incoming.turnEntries : [];
      setTurnSubmitted(Boolean(incoming.turnSubmitted));
      setVideoCorner(incoming.videoCorner);
      if (incoming.roundPhase === 'idle' && (!incoming.turnEntries || incoming.turnEntries.length === 0)) {
        setSavedNotification(null);
        setSyncError(null);
      }

      if (incoming.currentQuestionId) {
        const idx = QUIZ_QUESTIONS.findIndex((q) => q.id === incoming.currentQuestionId);
        if (idx >= 0) setCurrentQuestionIdx(idx);
      }

      if (incoming.roundPhase === 'active') {
        const expectedSec = (TOTAL_TURN_MS - syncedTurnMs) / 1000;
        void safePlayVideo(expectedSec);
      } else {
        safePauseVideo();
        if (incoming.roundPhase === 'idle' && videoRef.current) {
          try {
            videoRef.current.currentTime = 0;
          } catch {
            // ignore
          }
        }
      }

      // Mirror scroll cleanly on connected Admin laptop (instant without smooth-scroll echo loop)
      if (typeof incoming.scrollPercent === 'number' && !isInitialHydration) {
        suppressScrollPushRef.current = true;
        lastSentScrollPctRef.current = incoming.scrollPercent;
        const maxDocScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        if (maxDocScroll > 0) {
          window.scrollTo({
            top: Math.round((incoming.scrollPercent / 100) * maxDocScroll),
            behavior: 'auto',
          });
        }
        window.setTimeout(() => {
          suppressScrollPushRef.current = false;
        }, 450);
      }

      if (!isInitialHydration && incoming.lastActionLabel) {
        setMirrorNotice(incoming.lastActionLabel);
        window.setTimeout(() => setMirrorNotice(null), 2600);
      }
    },
    [clientId, safePlayVideo, safePauseVideo]
  );

  // Connect Two-Device Rapid Fire Admin Mirror SSE Stream ONLY inside RapidFireStage
  useEffect(() => {
    let alive = true;
    const token = getSavedAuthToken('admin');
    if (!token) return;

    void apiFetchRapidFireLive().then((live) => {
      if (alive && live && live.syncVersion > 1) {
        applyIncomingMirror(live, true);
      }
    });

    const es = new EventSource(
      `/api/admin/rapid-fire-events?token=${encodeURIComponent(token)}`
    );
    es.onopen = () => {
      if (alive) setMirrorConnected(true);
    };
    es.addEventListener('rapidfire', (ev: MessageEvent) => {
      if (!alive) return;
      try {
        setMirrorConnected(true);
        const live = JSON.parse(ev.data) as RapidFireLiveState;
        applyIncomingMirror(live, false);
      } catch {
        // ignore
      }
    });
    es.onerror = () => {
      if (alive) setMirrorConnected(false);
    };

    return () => {
      alive = false;
      es.close();
    };
  }, [applyIncomingMirror]);

  // Throttled scroll sync ONLY while Rapid Fire Quiz is mounted!
  useEffect(() => {
    const onScroll = () => {
      if (suppressScrollPushRef.current) return;
      if (scrollThrottleTimerRef.current) return;
      scrollThrottleTimerRef.current = window.setTimeout(() => {
        scrollThrottleTimerRef.current = null;
        const maxDocScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const pct = Math.max(0, Math.min(100, Math.round((window.scrollY / maxDocScroll) * 100)));
        if (pct === lastSentScrollPctRef.current) return;
        lastSentScrollPctRef.current = pct;
        void apiSyncRapidFireLive({
          originClientId: clientId,
          scrollPercent: pct,
          lastActionLabel: `Partner Admin device scrolled Rapid Fire view (${pct}%)`,
          lastActionAtMs: Date.now(),
        });
      }, 180);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (scrollThrottleTimerRef.current) {
        window.clearTimeout(scrollThrottleTimerRef.current);
      }
    };
  }, [clientId]);

  useEffect(() => {
    if (roundPhase === 'idle' && !answeredCurrent) {
      const curr = QUIZ_QUESTIONS[currentQuestionIdx];
      if (!curr || usedSet.has(curr.id)) {
        const unused = QUIZ_QUESTIONS.map((q, idx) => ({ q, idx })).filter(
          ({ q }) => !usedSet.has(q.id)
        );
        if (unused.length > 0) {
          setCurrentQuestionIdx(unused[Math.floor(Math.random() * unused.length)].idx);
        }
      }
    }
  }, [usedSet, currentQuestionIdx, roundPhase, answeredCurrent]);

  useEffect(() => {
    if (!eligibleCouples.some((c) => c.srNo === selectedCoupleNo) && eligibleCouples[0]) {
      setSelectedCoupleNo(eligibleCouples[0].srNo);
    }
  }, [eligibleCouples, selectedCoupleNo]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = videoMuted;
  }, [videoMuted]);

  const perJudgeTurnDelta = useMemo(
    () => turnEntries.reduce((sum, e) => sum + e.deltaPerJudge, 0),
    [turnEntries]
  );
  const combinedTurnDelta = perJudgeTurnDelta * 3;
  const correctCount = turnEntries.filter((e) => e.outcome === 'correct').length;
  const wrongCount = turnEntries.filter((e) => e.outcome === 'wrong').length;
  const skippedCount = turnEntries.filter((e) => e.outcome === 'skipped').length;
  const timeoutCount = turnEntries.filter((e) => e.outcome === 'timeout').length;
  const skipsRemaining = Math.max(0, MAX_SKIPS_PER_TURN - skippedCount);

  const nextEligibleCouple = useMemo(() => {
    if (eligibleCouples.length === 0) return null;
    const curIdx = eligibleCouples.findIndex((c) => c.srNo === selectedCoupleNo);
    for (let offset = 1; offset <= eligibleCouples.length; offset++) {
      const cand = eligibleCouples[(Math.max(0, curIdx) + offset) % eligibleCouples.length];
      if (cand.srNo !== selectedCoupleNo && !state.quizRecords?.[`rapidFire_${cand.srNo}`]) {
        return cand;
      }
    }
    const nextIdx = curIdx >= 0 ? (curIdx + 1) % eligibleCouples.length : 0;
    return eligibleCouples[nextIdx];
  }, [eligibleCouples, selectedCoupleNo, state.quizRecords]);

  const turnNeedsSubmit = roundPhase === 'finished' && !turnSubmitted;
  const switchOrStartLocked =
    turnNeedsSubmit || roundPhase === 'active' || roundPhase === 'paused';

  const pickNextUnusedIdx = useCallback(
    (extraExcludeIds: number[] = []): number => {
      const skip = new Set<number>([
        ...usedSet,
        ...extraExcludeIds,
        ...(currentQuestion ? [currentQuestion.id] : []),
      ]);
      const candidates = QUIZ_QUESTIONS.map((q, idx) => ({ q, idx })).filter(
        ({ q }) => !skip.has(q.id)
      );
      if (candidates.length === 0) return -1;
      return candidates[Math.floor(Math.random() * candidates.length)].idx;
    },
    [usedSet, currentQuestion]
  );

  // Dual Timers
  useEffect(() => {
    if (roundPhase !== 'active') {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.max(0, now - (lastTickRef.current ?? now));
      lastTickRef.current = now;

      const nextTurnMs = Math.max(0, turnMsRef.current - delta);
      turnMsRef.current = nextTurnMs;
      setTurnRemainingMs(nextTurnMs);

      const v = videoRef.current;
      if (v && v.readyState >= 2 && !v.paused && nextTurnMs > 0) {
        const expectedSec = (TOTAL_TURN_MS - nextTurnMs) / 1000;
        if (
          Math.abs(v.currentTime - expectedSec) > 0.65 &&
          now - lastVideoSyncAtRef.current > 2500
        ) {
          v.currentTime = expectedSec;
          lastVideoSyncAtRef.current = now;
        }
      }

      if (nextTurnMs <= 0) {
        phaseRef.current = 'finished';
        setRoundPhase('finished');
        setFinishReason('time2min');
        safePauseVideo();
        if (!answeredRef.current) {
          answeredRef.current = true;
          setAnsweredCurrent(true);
          setTimedOutCurrent(true);
          const curQ = currentQRef.current;
          let updatedEntries = entriesRef.current;
          if (curQ && !entriesRef.current.some((e) => e.questionId === curQ.id)) {
            updatedEntries = [
              ...entriesRef.current,
              { questionId: curQ.id, selectedIdx: null, outcome: 'timeout', deltaPerJudge: 0 },
            ];
            entriesRef.current = updatedEntries;
            setTurnEntries(updatedEntries);
            void onConsumeQuestion(curQ.id);
          }
          void pushLiveMirror(
            {
              turnRemainingMs: 0,
              roundPhase: 'finished',
              finishReason: 'time2min',
              answeredCurrent: true,
              timedOutCurrent: true,
              turnEntries: updatedEntries,
            },
            curQ ? `2-Min Timer Ended on Q${curQ.id}` : '2-Min Timer Ended'
          );
        } else {
          void pushLiveMirror(
            {
              turnRemainingMs: 0,
              roundPhase: 'finished',
              finishReason: 'time2min',
            },
            '2-Min Timer Ended'
          );
        }
        return;
      }

      if (!answeredRef.current) {
        const nextQMs = Math.max(0, qMsRef.current - delta);
        qMsRef.current = nextQMs;
        setQRemainingMs(nextQMs);

        if (nextQMs <= 0 && currentQRef.current) {
          const qid = currentQRef.current.id;
          answeredRef.current = true;
          setAnsweredCurrent(true);
          setTimedOutCurrent(true);
          setSelectedOptionIdx(null);

          const nextEntries: RapidFireTurnEntry[] = [
            ...entriesRef.current,
            { questionId: qid, selectedIdx: null, outcome: 'timeout', deltaPerJudge: 0 },
          ];
          entriesRef.current = nextEntries;
          setTurnEntries(nextEntries);
          void onConsumeQuestion(qid);

          if (nextEntries.length >= MAX_QUESTIONS_PER_TURN) {
            phaseRef.current = 'finished';
            setRoundPhase('finished');
            setFinishReason('max10');
            safePauseVideo();
            void pushLiveMirror(
              {
                qRemainingMs: 0,
                answeredCurrent: true,
                timedOutCurrent: true,
                selectedOptionIdx: null,
                turnEntries: nextEntries,
                roundPhase: 'finished',
                finishReason: 'max10',
              },
              `Q${qid} 30s Timeout — Completed 10/10 Questions`
            );
          } else {
            void pushLiveMirror(
              {
                qRemainingMs: 0,
                answeredCurrent: true,
                timedOutCurrent: true,
                selectedOptionIdx: null,
                turnEntries: nextEntries,
              },
              `30s Time Up on Q${qid} (0 pts)`
            );
          }
        }
      }
    }, 80);

    return () => window.clearInterval(id);
  }, [roundPhase, onConsumeQuestion, safePauseVideo]);

  useEffect(() => () => safePauseVideo(), [safePauseVideo]);

  const handleStartTurn = async () => {
    if (turnNeedsSubmit) {
      setSyncError(
        `Please submit points for Couple #${selectedCoupleNo} before starting another question or switching contestants!`
      );
      return;
    }
    setSavedNotification(null);
    setSyncError(null);

    if (roundPhase === 'paused') {
      setRoundPhase('active');
      phaseRef.current = 'active';
      const expectedSec = (TOTAL_TURN_MS - turnMsRef.current) / 1000;
      await safePlayVideo(expectedSec);
      await pushLiveMirror(
        { roundPhase: 'active', turnRemainingMs: turnMsRef.current, qRemainingMs: qMsRef.current },
        `Couple #${selectedCoupleNo} Resumed 2-Min Rapid Fire Timer`
      );
      return;
    }

    let nextIdx = currentQuestionIdx;
    if (!currentQuestion || answeredCurrent || usedSet.has(currentQuestion.id)) {
      nextIdx = pickNextUnusedIdx([]);
    }
    if (nextIdx === -1) {
      setFinishReason('poolExhausted');
      setRoundPhase('finished');
      await pushLiveMirror({ roundPhase: 'finished', finishReason: 'poolExhausted' }, 'Pool Exhausted');
      return;
    }

    const qToConsume = QUIZ_QUESTIONS[nextIdx];
    setCurrentQuestionIdx(nextIdx);
    await onConsumeQuestion(qToConsume.id);

    setTurnRemainingMs(TOTAL_TURN_MS);
    turnMsRef.current = TOTAL_TURN_MS;
    setQRemainingMs(PER_QUESTION_MS);
    qMsRef.current = PER_QUESTION_MS;
    setTurnEntries([]);
    entriesRef.current = [];
    setTurnSubmitted(false);
    setAnsweredCurrent(false);
    answeredRef.current = false;
    setSelectedOptionIdx(null);
    setTimedOutCurrent(false);
    setFinishReason(null);
    setRoundPhase('active');
    phaseRef.current = 'active';
    await safePlayVideo(0);
    await pushLiveMirror(
      {
        roundPhase: 'active',
        finishReason: null,
        turnRemainingMs: TOTAL_TURN_MS,
        qRemainingMs: PER_QUESTION_MS,
        currentQuestionId: qToConsume.id,
        answeredCurrent: false,
        selectedOptionIdx: null,
        timedOutCurrent: false,
        turnEntries: [],
        turnSubmitted: false,
      },
      `Couple #${selectedCoupleNo} Started 2-Min Rapid Fire Turn (Q${qToConsume.id})`
    );
  };

  const handlePauseToggle = async () => {
    if (roundPhase === 'active') {
      setRoundPhase('paused');
      phaseRef.current = 'paused';
      safePauseVideo();
      await pushLiveMirror(
        { roundPhase: 'paused', turnRemainingMs: turnMsRef.current, qRemainingMs: qMsRef.current },
        `Paused Rapid Fire at ${formatMMSS(turnMsRef.current / 1000)}`
      );
    } else if (roundPhase === 'paused') {
      await handleStartTurn();
    }
  };

  const handleResetTurn = async (nextCouple?: number, bypassSubmitLock = false) => {
    if (!bypassSubmitLock && turnNeedsSubmit) {
      setSyncError(
        `Submit points for Couple #${selectedCoupleNo} first before switching contestant or generating another question!`
      );
      return;
    }
    safePauseVideo();
    if (videoRef.current) {
      try {
        videoRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    const targetCouple = typeof nextCouple === 'number' ? nextCouple : selectedCoupleNo;
    if (typeof nextCouple === 'number') setSelectedCoupleNo(nextCouple);
    setRoundPhase('idle');
    phaseRef.current = 'idle';
    setFinishReason(null);
    setTurnRemainingMs(TOTAL_TURN_MS);
    turnMsRef.current = TOTAL_TURN_MS;
    setQRemainingMs(PER_QUESTION_MS);
    qMsRef.current = PER_QUESTION_MS;
    setTurnEntries([]);
    entriesRef.current = [];
    setTurnSubmitted(false);
    setAnsweredCurrent(false);
    answeredRef.current = false;
    setSelectedOptionIdx(null);
    setTimedOutCurrent(false);
    setSavedNotification(null);
    setSyncError(null);
    const nextIdx = pickNextUnusedIdx([]);
    if (nextIdx >= 0) setCurrentQuestionIdx(nextIdx);
    const nextQId = nextIdx >= 0 ? QUIZ_QUESTIONS[nextIdx].id : null;
    await pushLiveMirror(
      {
        selectedCoupleNo: targetCouple,
        roundPhase: 'idle',
        finishReason: null,
        turnRemainingMs: TOTAL_TURN_MS,
        qRemainingMs: PER_QUESTION_MS,
        currentQuestionId: nextQId,
        answeredCurrent: false,
        selectedOptionIdx: null,
        timedOutCurrent: false,
        turnEntries: [],
        turnSubmitted: false,
      },
      typeof nextCouple === 'number'
        ? `Switched Active Rapid Fire Couple to #${nextCouple}`
        : `Reset Rapid Fire Turn (#${targetCouple})`
    );
  };

  const handleConfirmFullResetRapidNow = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!onFullResetRapidFire) return;
    setFullResetErr(null);
    if (!fullResetPasscode.trim()) {
      setFullResetErr('Please enter the Admin password to reset Rapid Fire scores & pool.');
      return;
    }
    setIsFullResetting(true);
    const res = await onFullResetRapidFire(fullResetPasscode);
    setIsFullResetting(false);
    if (!res.ok) {
      setFullResetErr(res.error || 'Incorrect password.');
      return;
    }
    setShowFullResetPrompt(false);
    setFullResetPasscode('');
    setFullResetErr(null);
    safePauseVideo();
    if (videoRef.current) {
      try {
        videoRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    setRoundPhase('idle');
    phaseRef.current = 'idle';
    setFinishReason(null);
    setTurnRemainingMs(TOTAL_TURN_MS);
    turnMsRef.current = TOTAL_TURN_MS;
    setQRemainingMs(PER_QUESTION_MS);
    qMsRef.current = PER_QUESTION_MS;
    setTurnEntries([]);
    entriesRef.current = [];
    setTurnSubmitted(false);
    setAnsweredCurrent(false);
    answeredRef.current = false;
    setSelectedOptionIdx(null);
    setTimedOutCurrent(false);
    setSyncError(null);
    setSelectedCoupleNo(eligibleCouples[0]?.srNo ?? 1);
    const freshIdx = QUIZ_QUESTIONS.length > 0 ? Math.floor(Math.random() * QUIZ_QUESTIONS.length) : 0;
    setCurrentQuestionIdx(freshIdx);
    setSavedNotification('Rapid Fire Pool + All Rapid Fire Couple Scores cleared cleanly (other rounds untouched).');
  };

  const handleNextCouple = async () => {
    if (!turnSubmitted) {
      setSyncError(
        `Please submit points for Couple #${selectedCoupleNo} first before advancing to Next Couple!`
      );
      return;
    }
    if (!nextEligibleCouple) return;
    await handleResetTurn(nextEligibleCouple.srNo, true);
  };

  const handleSelectOption = async (optIdx: number) => {
    if (!currentQuestion || answeredCurrent || roundPhase === 'finished') return;
    if (turnEntries.length >= MAX_QUESTIONS_PER_TURN) return;

    const isCorrect = optIdx === currentQuestion.correctIndex;
    const delta = isCorrect ? CORRECT_PER_JUDGE : WRONG_PER_JUDGE;
    const letter = (['A', 'B', 'C', 'D'] as const)[optIdx];

    setSelectedOptionIdx(optIdx);
    setAnsweredCurrent(true);
    answeredRef.current = true;
    setTimedOutCurrent(false);

    const nextEntries: RapidFireTurnEntry[] = [
      ...turnEntries,
      {
        questionId: currentQuestion.id,
        selectedIdx: optIdx,
        outcome: isCorrect ? 'correct' : 'wrong',
        deltaPerJudge: delta,
      },
    ];
    setTurnEntries(nextEntries);
    entriesRef.current = nextEntries;
    await onConsumeQuestion(currentQuestion.id);

    const hit10 = nextEntries.length >= MAX_QUESTIONS_PER_TURN;
    let nextPhase: 'idle' | 'active' | 'paused' | 'finished' = roundPhase;
    if (hit10) {
      nextPhase = 'finished';
      setRoundPhase('finished');
      phaseRef.current = 'finished';
      setFinishReason('max10');
      safePauseVideo();
    } else if (roundPhase !== 'active') {
      nextPhase = 'active';
      setRoundPhase('active');
      phaseRef.current = 'active';
      const expectedSec = (TOTAL_TURN_MS - turnMsRef.current) / 1000;
      await safePlayVideo(expectedSec);
    }

    await pushLiveMirror(
      {
        selectedOptionIdx: optIdx,
        answeredCurrent: true,
        timedOutCurrent: false,
        turnEntries: nextEntries,
        turnRemainingMs: turnMsRef.current,
        qRemainingMs: qMsRef.current,
        roundPhase: nextPhase,
        finishReason: hit10 ? 'max10' : finishReason,
      },
      `Couple #${selectedCoupleNo} clicked Option ${letter} on Q${currentQuestion.id} (${
        isCorrect ? 'Correct +100' : 'Wrong -50'
      })`
    );
  };

  const handleRevealOnly = async () => {
    if (!currentQuestion || answeredCurrent || roundPhase === 'finished') return;
    setSelectedOptionIdx(null);
    setAnsweredCurrent(true);
    answeredRef.current = true;
    setTimedOutCurrent(false);

    const nextEntries: RapidFireTurnEntry[] = [
      ...turnEntries,
      { questionId: currentQuestion.id, selectedIdx: null, outcome: 'timeout', deltaPerJudge: 0 },
    ];
    setTurnEntries(nextEntries);
    entriesRef.current = nextEntries;
    await onConsumeQuestion(currentQuestion.id);

    const hit10 = nextEntries.length >= MAX_QUESTIONS_PER_TURN;
    if (hit10) {
      setRoundPhase('finished');
      phaseRef.current = 'finished';
      setFinishReason('max10');
      safePauseVideo();
    }
    await pushLiveMirror(
      {
        selectedOptionIdx: null,
        answeredCurrent: true,
        timedOutCurrent: false,
        turnEntries: nextEntries,
        roundPhase: hit10 ? 'finished' : roundPhase,
        finishReason: hit10 ? 'max10' : finishReason,
      },
      `Revealed Answer for Q${currentQuestion.id}`
    );
  };

  const handleSkipOrNext = async () => {
    if (!currentQuestion || roundPhase === 'finished' || turnEntries.length >= MAX_QUESTIONS_PER_TURN) {
      return;
    }

    let nextEntries = turnEntries;
    const excludeIds: number[] = [currentQuestion.id];
    const wasSkip = !answeredCurrent;

    if (wasSkip) {
      if (skipsRemaining <= 0) return;
      nextEntries = [
        ...turnEntries,
        { questionId: currentQuestion.id, selectedIdx: null, outcome: 'skipped', deltaPerJudge: 0 },
      ];
      setTurnEntries(nextEntries);
      entriesRef.current = nextEntries;
      await onConsumeQuestion(currentQuestion.id);

      if (nextEntries.length >= MAX_QUESTIONS_PER_TURN) {
        setAnsweredCurrent(true);
        answeredRef.current = true;
        setRoundPhase('finished');
        phaseRef.current = 'finished';
        setFinishReason('max10');
        safePauseVideo();
        await pushLiveMirror(
          {
            answeredCurrent: true,
            turnEntries: nextEntries,
            roundPhase: 'finished',
            finishReason: 'max10',
          },
          `Skipped Q${currentQuestion.id} — Completed 10/10 Questions`
        );
        return;
      }
    }

    const nextIdx = pickNextUnusedIdx(excludeIds);
    if (nextIdx === -1) {
      setFinishReason('poolExhausted');
      setRoundPhase('finished');
      phaseRef.current = 'finished';
      setAnsweredCurrent(true);
      answeredRef.current = true;
      safePauseVideo();
      await pushLiveMirror(
        {
          roundPhase: 'finished',
          finishReason: 'poolExhausted',
          turnEntries: nextEntries,
          answeredCurrent: true,
        },
        'Pool Exhausted'
      );
      return;
    }

    const nextQ = QUIZ_QUESTIONS[nextIdx];
    const shouldActivate = roundPhase !== 'active';
    setCurrentQuestionIdx(nextIdx);
    setAnsweredCurrent(false);
    answeredRef.current = false;
    setSelectedOptionIdx(null);
    setTimedOutCurrent(false);
    setQRemainingMs(PER_QUESTION_MS);
    qMsRef.current = PER_QUESTION_MS;
    if (shouldActivate) {
      setRoundPhase('active');
      phaseRef.current = 'active';
      void safePlayVideo();
    }

    await onConsumeQuestion(nextQ.id);

    await pushLiveMirror(
      {
        roundPhase: 'active',
        currentQuestionId: nextQ.id,
        answeredCurrent: false,
        selectedOptionIdx: null,
        timedOutCurrent: false,
        qRemainingMs: PER_QUESTION_MS,
        turnEntries: nextEntries,
      },
      wasSkip ? `Skipped to Q${nextQ.id} (${MAX_SKIPS_PER_TURN - nextEntries.filter((e) => e.outcome === 'skipped').length} skips left)` : `Advanced to Q${nextQ.id}`
    );
  };

  const handlePostRapidScoreToJudges = async () => {
    setSyncError(null);
    const turnRecord: QuizTurnRecord = {
      coupleNo: selectedCoupleNo,
      roundId: 'rapidFire',
      questionsAttempted: turnEntries.length,
      correctCount,
      wrongCount,
      skippedCount,
      timedOutCount: timeoutCount,
      perJudgeDelta: perJudgeTurnDelta,
      combinedDelta: combinedTurnDelta,
      syncedToJudges: true,
      updatedAt: new Date().toISOString(),
    };
    const res = await onPostRapidFireScore(
      selectedCoupleNo,
      perJudgeTurnDelta,
      turnRecord,
      turnEntries.map((e) => e.questionId)
    );
    if (!res.ok) {
      setSyncError(res.error || 'Could not submit Rapid Fire score');
      return;
    }
    setTurnSubmitted(true);
    setSavedNotification(
      `Submitted ${perJudgeTurnDelta >= 0 ? `+${perJudgeTurnDelta}` : perJudgeTurnDelta} per judge (${combinedTurnDelta >= 0 ? `+${combinedTurnDelta}` : combinedTurnDelta} combined) for Couple #${selectedCoupleNo}! Click "Next Couple" to proceed.`
    );
    await pushLiveMirror(
      { turnSubmitted: true },
      `Submitted Rapid Fire Points for Couple #${selectedCoupleNo}`
    );
  };

  const qSecLeft = Math.ceil(qRemainingMs / 1000);
  const qPct = Math.max(0, Math.min(100, (qRemainingMs / PER_QUESTION_MS) * 100));
  const questionSlotDisplay = answeredCurrent
    ? Math.max(1, turnEntries.length)
    : Math.min(MAX_QUESTIONS_PER_TURN, turnEntries.length + 1);

  const selectedCoupleObj = eligibleCouples.find((c) => c.srNo === selectedCoupleNo);
  const filteredBank = useMemo(() => {
    const q = bankFilter.trim().toLowerCase();
    if (!q) return QUIZ_QUESTIONS;
    return QUIZ_QUESTIONS.filter(
      (item) =>
        String(item.id).includes(q) ||
        item.questionEn.toLowerCase().includes(q) ||
        item.questionHi.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [bankFilter]);

  const stagePanel = (
    <div
      className={`md:col-span-7 lg:col-span-8 flex flex-col gap-3 ${
        videoCorner === 'left' ? 'md:order-2' : 'md:order-1'
      }`}
    >
      {/* Top Bar + Two-Device Mirror Pill (2 clean non-overflowing rows) */}
      <div className="gala-surface rounded-2xl p-3 flex flex-col gap-2.5 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-0.5">
              Top 10 Finalist
            </label>
            <select
              value={selectedCoupleNo}
              disabled={switchOrStartLocked}
              onChange={(e) => void handleResetTurn(Number(e.target.value))}
              title={
                switchOrStartLocked
                  ? 'Finish or submit the current couple points before switching'
                  : 'Select Top 10 Finalist'
              }
              className="w-full px-3 py-1.5 rounded-lg bg-[#030A26] border border-amber-400/45 text-sm font-bold text-white disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {eligibleCouples.map((c) => (
                <option key={c.srNo} value={c.srNo}>
                  #{c.srNo} — {getFinaleCoupleDisplayName(c.srNo, c.name)}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[82px] px-2.5 py-1 rounded-lg bg-[#030A26] border border-white/15">
            <div className="text-[10px] font-bold uppercase text-slate-400">Questions</div>
            <div className="text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
              {turnEntries.length} / {MAX_QUESTIONS_PER_TURN}
            </div>
          </div>

          <div className="min-w-[78px] px-2.5 py-1 rounded-lg bg-[#030A26] border border-white/15">
            <div className="text-[10px] font-bold uppercase text-slate-400">Skips Left</div>
            <div
              className={`text-sm font-extrabold tabular-nums whitespace-nowrap ${
                skipsRemaining === 0 ? 'text-red-300' : 'text-sky-300'
              }`}
            >
              {skipsRemaining} / {MAX_SKIPS_PER_TURN}
            </div>
          </div>

          <div className="min-w-[136px] px-2.5 py-1 rounded-lg bg-[#030A26] border border-white/15">
            <div className="text-[10px] font-bold uppercase text-slate-400">Tally (+100/-50)</div>
            <div
              className={`text-sm font-extrabold tabular-nums whitespace-nowrap ${
                perJudgeTurnDelta >= 0 ? 'text-emerald-300' : 'text-red-300'
              }`}
            >
              {perJudgeTurnDelta >= 0 ? `+${perJudgeTurnDelta}` : perJudgeTurnDelta}/j{' '}
              <span className="text-[11px] font-normal text-slate-300">
                ({combinedTurnDelta >= 0 ? `+${combinedTurnDelta}` : combinedTurnDelta})
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap ${
              mirrorConnected
                ? 'bg-emerald-950/75 border-emerald-400/50 text-emerald-200'
                : 'bg-amber-950/75 border-amber-400/50 text-amber-200'
            }`}
          >
            <MonitorSmartphone className="w-3.5 h-3.5 shrink-0" />
            {mirrorConnected ? '2-Device Live Mirror' : 'Connecting Mirror...'}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {onFullResetRapidFire && (
              <button
                type="button"
                onClick={() => {
                  setShowFullResetPrompt(true);
                  setFullResetErr(null);
                }}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-950/80 border border-red-400/60 text-xs font-extrabold text-red-200 hover:bg-red-600 hover:text-white transition whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                Full Reset (+ Scores)
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const next = videoCorner === 'right' ? 'left' : 'right';
                setVideoCorner(next);
                void pushLiveMirror({ videoCorner: next }, `Moved video to ${next} corner`);
              }}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#081A5C] border border-amber-400/35 text-xs font-semibold text-white hover:border-amber-400 whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              Video: {videoCorner === 'right' ? 'Right' : 'Left'}
            </button>

            <button
              type="button"
              onClick={() => setShowBankModal(true)}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#081A5C] border border-sky-400/45 text-xs font-semibold text-sky-200 hover:border-sky-300 tabular-nums whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              PPT ({120 - usedSet.size} Left)
            </button>
          </div>
        </div>
      </div>

      {/* Non-shifting Floating Status Toasts (never pushes quiz card or buttons up/down) */}
      {(mirrorNotice || syncError || savedNotification) && (
        <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-2 max-w-md pointer-events-none">
          {mirrorNotice && (
            <div
              role="status"
              className="rounded-xl px-4 py-2 bg-sky-950/95 border border-sky-400/80 text-sky-100 text-xs font-bold flex items-center gap-2 shadow-2xl"
            >
              <MonitorSmartphone className="w-4 h-4 text-sky-300 shrink-0 animate-pulse" />
              <span>Synced Action: {mirrorNotice}</span>
            </div>
          )}
          {syncError && (
            <div className="rounded-xl px-4 py-2.5 bg-red-950/95 border border-red-400/80 text-xs text-red-100 font-semibold flex items-center gap-2 shadow-2xl">
              <AlertTriangle className="w-4 h-4 text-red-300 shrink-0" />
              {syncError}
            </div>
          )}
          {savedNotification && (
            <div className="rounded-xl px-4 py-2.5 bg-emerald-950/95 border border-emerald-400/80 text-emerald-200 text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-2xl">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              {savedNotification}
            </div>
          )}
        </div>
      )}

      {poolExhausted || !currentQuestion ? (
        <div className="gala-surface rounded-2xl p-8 text-center space-y-3 border-2 border-amber-400/50">
          <Lock className="w-10 h-10 text-amber-400 mx-auto" />
          <h3 className="text-xl font-extrabold text-white">
            All 120 Rapid Fire Questions Have Been Asked
          </h3>
          <p className="text-sm text-slate-300 max-w-lg mx-auto">
            Zero questions repeat across reloads until you click <strong>Reset the Pool</strong> inside the Exclusive Admin tab.
          </p>
        </div>
      ) : (
        <div className="gala-surface rounded-2xl p-3.5 sm:p-4 space-y-3 border-2 border-amber-400/50">
          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2 min-h-[24px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="px-2.5 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/40 text-amber-300 font-bold tabular-nums whitespace-nowrap">
                  Final Round • Turn Q{questionSlotDisplay} / {MAX_QUESTIONS_PER_TURN}
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-[#040B27] border border-white/15 text-slate-200 font-semibold truncate">
                  {CATEGORY_LABEL[currentQuestion.category]}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-200 font-bold whitespace-nowrap shrink-0">
                Random Only
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-300 tabular-nums whitespace-nowrap">
              <span>PPT Q{currentQuestion.id} / 120</span>
              <span>+100 Right / -50 Wrong</span>
            </div>
          </div>

          {/* Fixed Height Question Box — 0px height variation between short and long bilingual questions */}
          <div className="rounded-2xl px-3.5 py-2.5 h-[126px] sm:h-[134px] overflow-y-auto flex flex-col justify-center bg-[#072282] border-2 border-amber-400 text-center space-y-1.5 shadow-inner">
            <h2 className="text-base sm:text-lg font-extrabold text-white leading-snug">
              <span className="text-amber-400 mr-2">Q{currentQuestion.id}.</span>
              {currentQuestion.questionEn}
            </h2>
            <p className="hindi-question text-sm sm:text-base font-bold text-[#FDE68A] leading-snug">
              {currentQuestion.questionHi}
            </p>
          </div>

          {/* 30s Question Timer */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-3.5 rounded-full bg-[#09195C] border border-amber-400/50 p-0.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  timedOutCurrent || qSecLeft <= 5
                    ? 'bg-red-600'
                    : qSecLeft <= 15
                    ? 'bg-orange-600'
                    : 'bg-[#EE701E]'
                }`}
                style={{ width: `${qPct}%` }}
              />
            </div>
            <div
              className={`min-w-[80px] text-center px-2.5 py-1 rounded-lg border text-xs font-extrabold tabular-nums ${
                timedOutCurrent
                  ? 'bg-red-600 border-red-300 text-white'
                  : qSecLeft <= 5 && roundPhase === 'active'
                  ? 'bg-red-700 border-amber-300 text-white animate-pulse'
                  : qSecLeft <= 15 && roundPhase === 'active'
                  ? 'bg-orange-700 border-amber-300 text-white'
                  : 'bg-[#072282] border-amber-400 text-amber-300'
              }`}
            >
              {timedOutCurrent ? 'TIME UP' : `${String(qSecLeft).padStart(2, '0')} SEC`}
            </div>
          </div>

          {/* Options A-D */}
          <div className="grid grid-cols-1 gap-2">
            {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => {
              const isCorrectOpt = idx === currentQuestion.correctIndex;
              const isChosenOpt = selectedOptionIdx === idx;

              let cardClasses =
                'bg-[#072282] border-amber-400/75 text-white hover:bg-[#0B2CA6] hover:border-amber-300 cursor-pointer transition-colors duration-150';
              let cardStyle: React.CSSProperties | undefined;
              let letterClasses = 'text-amber-400';
              let statusBadge: React.ReactNode = null;

              if (answeredCurrent) {
                if (isCorrectOpt) {
                  cardClasses = 'text-white shadow-lg shadow-emerald-600/30';
                  cardStyle = { backgroundColor: '#15803D', borderColor: '#4ADE80' };
                  letterClasses = 'text-emerald-200';
                  statusBadge = (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-300 text-emerald-100 text-[11px] font-extrabold whitespace-nowrap">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      +100 / Judge
                    </span>
                  );
                } else if (isChosenOpt) {
                  cardClasses = 'text-white shadow-lg shadow-red-600/30';
                  cardStyle = { backgroundColor: '#B91C1C', borderColor: '#F87171' };
                  letterClasses = 'text-red-200';
                  statusBadge = (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-950/80 border border-red-300 text-red-100 text-[11px] font-extrabold whitespace-nowrap">
                      <XCircle className="w-3 h-3 shrink-0" />
                      -50 / Judge
                    </span>
                  );
                } else {
                  cardClasses = 'bg-[#05144D]/65 border-slate-600/35 text-slate-300 opacity-70';
                  letterClasses = 'text-slate-400';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-${letter}`}
                  type="button"
                  disabled={answeredCurrent || roundPhase === 'finished'}
                  onClick={() => void handleSelectOption(idx)}
                  style={cardStyle}
                  className={`w-full h-[56px] overflow-hidden text-left px-3.5 rounded-xl border-2 flex items-center justify-between gap-2 ${cardClasses}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className={`text-base font-extrabold shrink-0 ${letterClasses}`}>
                      {letter}
                    </span>
                    <span className="text-sm sm:text-[15px] font-bold leading-tight line-clamp-2">
                      {currentQuestion.options[idx]}
                    </span>
                  </div>
                  <div className="w-[116px] sm:w-[126px] shrink-0 flex justify-end">
                    {statusBadge}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 100% Locked 5-Column Control Row: fixed positions & widths across every click/skip/answer state */}
          <div className="pt-2.5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5 sm:gap-2 w-full items-stretch">
            {/* Slot 1: Start / Pause / Resume / Next Couple */}
            {roundPhase === 'idle' ? (
              <button
                type="button"
                onClick={() => void handleStartTurn()}
                className="w-full h-10 px-1.5 inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-[11px] sm:text-xs shadow-lg whitespace-nowrap overflow-hidden"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                Start 2-Min
              </button>
            ) : roundPhase === 'finished' ? (
              <button
                type="button"
                disabled={!turnSubmitted || !nextEligibleCouple}
                onClick={() => void handleNextCouple()}
                className="w-full h-10 px-1.5 inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold text-[11px] sm:text-xs shadow-lg disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap overflow-hidden"
              >
                Next{nextEligibleCouple ? ` #${nextEligibleCouple.srNo}` : ' Couple'}
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handlePauseToggle()}
                className={`w-full h-10 px-1.5 inline-flex items-center justify-center gap-1 rounded-xl font-extrabold text-[11px] sm:text-xs border whitespace-nowrap overflow-hidden ${
                  roundPhase === 'paused'
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                    : 'bg-amber-400/20 text-amber-200 border-amber-400'
                }`}
              >
                {roundPhase === 'paused' ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" /> Resume
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 shrink-0" /> Pause
                  </>
                )}
              </button>
            )}

            {/* Slot 2: Reset Turn */}
            <button
              type="button"
              disabled={turnNeedsSubmit}
              onClick={() => void handleResetTurn()}
              title={turnNeedsSubmit ? 'Submit current turn points first' : 'Reset Turn'}
              className="w-full h-10 px-1.5 inline-flex items-center justify-center gap-1 rounded-xl bg-[#081A5C] border border-amber-400/35 text-[11px] sm:text-xs font-bold text-white disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap overflow-hidden"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              Reset Turn
            </button>

            {/* Slot 3: Reveal (Always mounted cleanly in Slot 3; disabled once answered/finished so zero position jump!) */}
            <button
              type="button"
              disabled={answeredCurrent || roundPhase === 'finished'}
              onClick={() => void handleRevealOnly()}
              className="w-full h-10 px-1.5 inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-900/50 border border-emerald-400/50 text-[11px] sm:text-xs font-bold text-emerald-200 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap overflow-hidden"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              Reveal
            </button>

            {/* Slot 4: Skip / Next Q */}
            <button
              type="button"
              disabled={
                roundPhase === 'finished' ||
                turnEntries.length >= MAX_QUESTIONS_PER_TURN ||
                (!answeredCurrent && skipsRemaining <= 0)
              }
              onClick={() => void handleSkipOrNext()}
              className="w-full h-10 px-1.5 inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 text-slate-950 font-extrabold text-[11px] sm:text-xs disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap overflow-hidden"
            >
              {answeredCurrent ? (
                <>
                  Next Q
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </>
              ) : skipsRemaining > 0 ? (
                <>
                  Skip ({skipsRemaining})
                  <SkipForward className="w-3.5 h-3.5 shrink-0" />
                </>
              ) : (
                <>No Skips</>
              )}
            </button>

            {/* Slot 5: Submit (Always mounted cleanly in Slot 5 so clicking Answer/Skip NEVER adds a button or wraps Row 2!) */}
            <button
              type="button"
              disabled={turnEntries.length === 0 || turnSubmitted}
              onClick={() => void handlePostRapidScoreToJudges()}
              className={`col-span-2 sm:col-span-1 w-full h-10 px-1.5 inline-flex items-center justify-center gap-1 rounded-xl border text-[11px] sm:text-xs font-extrabold whitespace-nowrap tabular-nums overflow-hidden disabled:opacity-40 disabled:cursor-not-allowed ${
                turnSubmitted
                  ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                  : 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 hover:bg-emerald-500/30'
              }`}
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              {turnSubmitted
                ? `Done (${perJudgeTurnDelta >= 0 ? `+${perJudgeTurnDelta}` : perJudgeTurnDelta})`
                : `Submit (${perJudgeTurnDelta >= 0 ? `+${perJudgeTurnDelta}` : perJudgeTurnDelta})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const cornerVideoPanel = (
    <div
      className={`md:col-span-5 lg:col-span-4 flex flex-col justify-between gap-3 max-w-[380px] w-full ${
        videoCorner === 'left' ? 'md:order-1 md:mr-auto' : 'md:order-2 md:ml-auto'
      }`}
    >
      <div className="gala-surface rounded-2xl p-3.5 space-y-2 border border-amber-400/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
            <Timer className="w-4 h-4" />
            Rapid Fire 2-Min Clock
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
              roundPhase === 'active'
                ? 'bg-emerald-400 text-slate-950 animate-pulse'
                : roundPhase === 'paused'
                ? 'bg-amber-400 text-slate-950'
                : roundPhase === 'finished'
                ? 'bg-red-500 text-white'
                : 'bg-slate-700 text-slate-200'
            }`}
          >
            {roundPhase}
          </span>
        </div>

        <div className="flex items-baseline justify-between">
          <div className="font-mono text-3xl sm:text-4xl font-black text-white tabular-nums">
            {formatMMSS(turnRemainingMs / 1000)}
          </div>
          <div className="text-right text-xs text-slate-300">
            <div>
              Couple <strong className="text-amber-300">#{selectedCoupleNo}</strong>
            </div>
            <div className="text-[11px] text-slate-300 truncate max-w-[165px]">
              {getFinaleCoupleDisplayName(selectedCoupleNo, selectedCoupleObj?.name)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: MAX_QUESTIONS_PER_TURN }, (_, idx) => {
            const entry = turnEntries[idx];
            let cls = 'bg-slate-800 border-slate-700';
            if (entry?.outcome === 'correct') cls = 'bg-emerald-500 border-emerald-300';
            else if (entry?.outcome === 'wrong') cls = 'bg-red-500 border-red-300';
            else if (entry) cls = 'bg-amber-500 border-amber-300';
            else if (idx === turnEntries.length && roundPhase === 'active')
              cls = 'bg-sky-400 border-sky-200 animate-pulse';
            return <div key={idx} className={`h-2 rounded-sm border ${cls}`} />;
          })}
        </div>

        <div className="min-h-[44px] flex items-center">
          {roundPhase === 'idle' && !poolExhausted ? (
            <button
              type="button"
              onClick={() => void handleStartTurn()}
              className="w-full h-10 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              Start 2-Min Heart Timer &amp; Video
            </button>
          ) : roundPhase === 'finished' ? (
            <div className="w-full flex items-center gap-1.5">
              <button
                type="button"
                disabled={turnSubmitted}
                onClick={() => void handlePostRapidScoreToJudges()}
                className="flex-1 h-10 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs disabled:opacity-55 whitespace-nowrap"
              >
                {turnSubmitted ? `Submitted ✓ (#${selectedCoupleNo})` : `Submit #${selectedCoupleNo}`}
              </button>
              <button
                type="button"
                disabled={!turnSubmitted || !nextEligibleCouple}
                onClick={() => void handleNextCouple()}
                className="flex-1 h-10 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold text-xs disabled:opacity-40 whitespace-nowrap"
              >
                Next{nextEligibleCouple ? ` #${nextEligibleCouple.srNo}` : ''} →
              </button>
            </div>
          ) : (
            <div className="w-full h-10 px-3 rounded-xl bg-[#030A26] border border-amber-400/35 flex items-center justify-between text-xs font-bold text-slate-200">
              <span>Turn Q{questionSlotDisplay} / {MAX_QUESTIONS_PER_TURN}</span>
              <span className={perJudgeTurnDelta >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                Score: {perJudgeTurnDelta >= 0 ? `+${perJudgeTurnDelta}` : perJudgeTurnDelta}/j
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Corner 2-Min LED Heart Timer Video Backdrop */}
      <div className="mt-auto gala-surface rounded-2xl p-2.5 border-2 border-amber-400/55 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between px-1 pb-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1 font-bold text-amber-300">
            <Heart className="w-3.5 h-3.5 text-amber-400 fill-amber-400/30" />
            LED Heart Timer Backdrop (2:00)
          </span>
          <button
            type="button"
            onClick={() => setVideoMuted((m) => !m)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#081A5C] border border-white/20 text-white text-[10px]"
          >
            {videoMuted ? (
              <VolumeX className="w-3 h-3 text-red-300" />
            ) : (
              <Volume2 className="w-3 h-3 text-emerald-300" />
            )}
            {videoMuted ? 'Muted' : 'Sound'}
          </button>
        </div>

        <div className="relative rounded-xl overflow-hidden bg-[#02071A] aspect-[5/4] border border-amber-400/30">
          <video
            ref={videoRef}
            src="/media/mr_and_mrs_jsg_2min_10x8.mp4"
            playsInline
            preload="auto"
            className="w-full h-full object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ boxShadow: 'inset 0 0 28px rgba(3, 8, 28, 0.72)' }}
          />
        </div>

        <div className="pt-1.5 px-1 flex items-center justify-between text-[10px] text-slate-400">
          <span>Mirrored live across Admin laptops</span>
          <span className="text-amber-300 font-semibold">10×8 LED</span>
        </div>
      </div>

      <div className="gala-surface rounded-xl p-2.5 text-xs space-y-1">
        <div className="flex items-center justify-between text-slate-200 font-bold">
          <span className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            Asked Pool: {usedSet.size} / 120
          </span>
          <span className="text-[10px] text-emerald-300">Zero-Repeat Locked</span>
        </div>
        <div className="text-[10px] text-slate-400 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          Reset Pool available exclusively in Admin Control.
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
        {stagePanel}
        {cornerVideoPanel}
      </div>

      {showBankModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="gala-surface rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden border-2 border-amber-400">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  120 Rapid Fire PPT Questions ({120 - usedSet.size} Unused)
                </h3>
                <p className="text-xs text-slate-400">
                  Asked questions stay locked across reloads until &ldquo;Reset the Pool&rdquo;.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBankModal(false)}
                className="px-3 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold"
              >
                Close
              </button>
            </div>
            <div className="p-3 border-b border-white/10">
              <input
                type="text"
                value={bankFilter}
                onChange={(e) => setBankFilter(e.target.value)}
                placeholder="Search question number, English, or Hindi..."
                className="w-full px-3 py-2 rounded-lg bg-[#030A26] border border-amber-400/35 text-sm text-white placeholder:text-slate-400"
              />
            </div>
            <div ref={bankScrollRef} className="flex-1 overflow-y-auto p-3 space-y-2">
              {filteredBank.map((q) => {
                const isUsed = usedSet.has(q.id);
                return (
                  <div
                    key={q.id}
                    className={`w-full text-left p-3 rounded-xl border ${
                      isUsed
                        ? 'bg-slate-900/50 border-slate-800 opacity-55'
                        : currentQuestion?.id === q.id
                        ? 'bg-amber-400/20 border-amber-400'
                        : 'bg-[#040D32] border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-bold text-amber-300">
                        Q{q.id} • {CATEGORY_LABEL[q.category]}
                      </span>
                      <span
                        className={
                          isUsed ? 'text-red-300 font-bold' : 'text-emerald-300 font-semibold'
                        }
                      >
                        {isUsed ? 'ASKED — LOCKED' : 'Unused'}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-white">{q.questionEn}</div>
                    <div className="hindi-question text-xs text-amber-200/90 mt-0.5">
                      {q.questionHi}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Password-Protected Full Rapid Fire Reset Modal (Exact same confirmation flow as GK Quiz) */}
      {showFullResetPrompt && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleConfirmFullResetRapidNow(e)}
            className="gala-surface rounded-2xl bg-[#040B27] w-full max-w-md p-5 border-2 border-red-400/75 shadow-2xl space-y-4"
          >
            <div>
              <h3 className="font-bold text-red-300 text-base flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                Full Reset Rapid Fire (Pool + Rapid Scores)
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Clears the 120-question Rapid Fire pool AND resets all finalists&apos; Rapid Fire scores to make Rapid Fire brand new. All other rounds (Primary R1–R5, GF1, GF2, Surprise) stay untouched.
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
                className="w-full px-3 py-2 rounded-lg bg-[#02071A] border border-amber-400/50 text-sm text-white"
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
                {isFullResetting ? 'Resetting...' : 'Verify & Full Reset Rapid Fire'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
