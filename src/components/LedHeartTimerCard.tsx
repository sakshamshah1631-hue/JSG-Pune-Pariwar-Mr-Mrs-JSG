import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';
import { formatMMSS } from '../lib/scoring';

interface LedHeartTimerCardProps {
  title: string;
  clockLabel: string;
  durationMs: number;
  startOffsetSec?: number;
  autoStartSignal?: number;
  startButtonLabel: string;
  resetButtonLabel: string;
  subtitle?: string;
}

export const LedHeartTimerCard: React.FC<LedHeartTimerCardProps> = ({
  title,
  clockLabel,
  durationMs,
  startOffsetSec = 0,
  autoStartSignal = 0,
  startButtonLabel,
  resetButtonLabel,
  subtitle = 'LED Heart Countdown • Tick-Tick Audio',
}) => {
  const [timerMs, setTimerMs] = useState<number>(durationMs);
  const [phase, setPhase] = useState<'idle' | 'running' | 'paused' | 'ended'>('idle');
  const [muted, setMuted] = useState<boolean>(false);

  const timerMsRef = useRef<number>(durationMs);
  const lastTickRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mutedRef = useRef<boolean>(muted);
  mutedRef.current = muted;
  const prevAutoStartRef = useRef<number>(autoStartSignal);

  const cancelTimeUpAnnouncement = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore speech cleanup errors
    }
  }, []);

  const announceTimeUp = useCallback(() => {
    if (mutedRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        [0, 0.28].forEach((offset, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(idx === 0 ? 880 : 1046.5, now + offset);
          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.23);
        });
        window.setTimeout(() => {
          void ctx.close().catch(() => undefined);
        }, 900);
      }
    } catch {
      // ignore Web Audio errors
    }

    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('Time up! Time up!');
        utter.rate = 1.05;
        utter.pitch = 1.05;
        utter.volume = 1;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // ignore speech errors
    }
  }, []);

  const seekToStart = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    try {
      v.pause();
      if (v.readyState >= 1) {
        v.currentTime = startOffsetSec;
      }
    } catch {
      // ignore seek errors before metadata loads
    }
  }, [startOffsetSec]);

  useEffect(() => {
    timerMsRef.current = durationMs;
    setTimerMs(durationMs);
    setPhase('idle');
    seekToStart();
    cancelTimeUpAnnouncement();
    return () => {
      cancelTimeUpAnnouncement();
      try {
        videoRef.current?.pause();
      } catch {
        // ignore
      }
    };
  }, [durationMs, seekToStart, cancelTimeUpAnnouncement]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  useEffect(() => {
    if (phase !== 'running') {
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
        setPhase('ended');
        try {
          videoRef.current?.pause();
        } catch {
          // ignore
        }
        announceTimeUp();
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [phase, announceTimeUp]);

  useEffect(() => {
    if (!autoStartSignal || autoStartSignal === prevAutoStartRef.current) return;
    prevAutoStartRef.current = autoStartSignal;
    cancelTimeUpAnnouncement();
    timerMsRef.current = durationMs;
    lastTickRef.current = performance.now();
    setTimerMs(durationMs);
    setPhase('running');
    const v = videoRef.current;
    if (!v) return;
    try {
      if (v.readyState >= 1) {
        v.currentTime = startOffsetSec;
      }
      v.muted = mutedRef.current;
      void v.play().catch(async () => {
        try {
          v.muted = true;
          setMuted(true);
          await v.play();
        } catch {
          // Fallback so countdown keeps running even if browser blocks autoplay
        }
      });
    } catch {
      // ignore play errors
    }
  }, [autoStartSignal, durationMs, startOffsetSec, cancelTimeUpAnnouncement]);

  const handleStartOrResume = async () => {
    cancelTimeUpAnnouncement();
    if (phase === 'ended' || timerMsRef.current <= 0) {
      timerMsRef.current = durationMs;
      setTimerMs(durationMs);
      seekToStart();
    }
    setPhase('running');
    const v = videoRef.current;
    if (!v) return;
    try {
      const targetSec =
        startOffsetSec + Math.max(0, (durationMs - timerMsRef.current) / 1000);
      if (v.readyState >= 1 && Math.abs(v.currentTime - targetSec) > 0.65) {
        v.currentTime = targetSec;
      }
      v.muted = muted;
      await v.play();
    } catch {
      try {
        v.muted = true;
        setMuted(true);
        await v.play();
      } catch {
        // Fallback so countdown clock keeps running even if browser blocks video autoplay
      }
    }
  };

  const handlePause = () => {
    setPhase('paused');
    try {
      videoRef.current?.pause();
    } catch {
      // ignore
    }
  };

  const handleReset = () => {
    cancelTimeUpAnnouncement();
    setPhase('idle');
    timerMsRef.current = durationMs;
    setTimerMs(durationMs);
    seekToStart();
  };

  const secLeft = Math.ceil(timerMs / 1000);
  const pct = Math.max(0, Math.min(100, (timerMs / durationMs) * 100));

  return (
    <div className="rounded-2xl p-4 bg-[#061342] border-2 border-amber-400/60 shadow-2xl space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
            <Heart className="w-3.5 h-3.5 text-red-400 fill-red-400 shrink-0" />
            <span className="truncate">{title}</span>
          </div>
          <div className="text-[10px] text-slate-300 truncate">{subtitle}</div>
        </div>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#030A26] border border-amber-400/40 text-[11px] font-bold text-slate-100 hover:border-amber-300 shrink-0"
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 text-amber-300" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
          )}
          {muted ? 'Muted' : 'Sound'}
        </button>
      </div>

      <div className="relative rounded-xl overflow-hidden bg-black aspect-[5/4] border border-amber-400/45 shadow-inner">
        <video
          ref={videoRef}
          src="/media/mr_and_mrs_jsg_2min_10x8.mp4"
          playsInline
          preload="auto"
          onLoadedMetadata={() => {
            if (videoRef.current && startOffsetSec > 0 && phase === 'idle') {
              try {
                videoRef.current.currentTime = startOffsetSec;
              } catch {
                // ignore
              }
            }
          }}
          onLoadedData={() => {
            if (
              videoRef.current &&
              startOffsetSec > 0 &&
              phase === 'idle' &&
              Math.abs(videoRef.current.currentTime - startOffsetSec) > 0.5
            ) {
              try {
                videoRef.current.currentTime = startOffsetSec;
              } catch {
                // ignore
              }
            }
          }}
          className="w-full h-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(0,0,0,0.68)]" />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-amber-200/85">
            <Timer className="w-3.5 h-3.5" />
            {clockLabel}
          </span>
          <span
            className={`font-display text-2xl font-black tabular-nums ${
              phase === 'ended'
                ? 'text-red-400 animate-pulse'
                : secLeft <= 10
                ? 'text-red-400'
                : secLeft <= 20
                ? 'text-orange-300'
                : 'text-amber-300'
            }`}
          >
            {phase === 'ended' ? 'TIME UP! TIME UP!' : formatMMSS(secLeft)}
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[#02071A] border border-amber-400/40 overflow-hidden p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              phase === 'ended' || secLeft <= 10
                ? 'bg-red-500'
                : secLeft <= 20
                ? 'bg-orange-400'
                : 'bg-gradient-to-r from-amber-400 to-orange-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {phase !== 'running' ? (
          <button
            type="button"
            onClick={() => void handleStartOrResume()}
            className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-xs shadow hover:brightness-105"
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            {phase === 'paused' ? 'Resume' : startButtonLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePause}
            className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-200 font-extrabold text-xs"
          >
            <Pause className="w-3.5 h-3.5 shrink-0" />
            Pause
          </button>
        )}

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-[#030A26] border border-amber-400/35 text-slate-100 font-bold text-xs hover:border-amber-400"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          {resetButtonLabel}
        </button>
      </div>
    </div>
  );
};
