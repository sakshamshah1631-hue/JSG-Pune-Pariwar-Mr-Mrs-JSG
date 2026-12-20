import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  History,
  LayoutGrid,
  Lock,
  LogOut,
  Power,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import { EventState, JudgeId, QuizTurnRecord, RoundId, ScoreField } from '../types/event';
import { AGE_GROUPS, JUDGES, OFFICIAL_COUPLE_NAMES, ROUNDS, getActiveOrderedRounds } from '../data/eventConfig';
import { getSavedAuthToken } from '../lib/syncClient';
import {
  ALWAYS_OPEN_ROUNDS,
  checkRoundUnlockGate,
  getCoupleBatchStyle,
  getDraftRoundScore,
  getEffectiveTop10CoupleNos,
  getEligibleCouplesForRound,
  getEntry,
  getFinaleCoupleDisplayName,
  getPrimaryTableRows,
  getSubmittedRoundScore,
  isRoundEnabled,
  isRoundUnlockedOverride,
} from '../lib/scoring';
import { TenTableScoreBox } from './TenTableScoreBox';
import { StageHub } from './StageHub';

interface AdminPanelProps {
  state: EventState;
  onAdminAction: (
    endpoint: string,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string }>;
  onConsumeQuestion: (questionId: number) => Promise<void>;
  onConsumeGkPair: (pairNo: number) => Promise<void>;
  onPostStageScore: (payload: {
    roundId: 'gkQuiz' | 'matchFollowing' | 'rapidFire';
    coupleNo: number;
    perJudgeScore: number;
    turnRecord?: QuizTurnRecord;
    addUsedQuestionIds?: number[];
    addUsedGkPairNos?: number[];
  }) => Promise<{ ok: boolean; error?: string }>;
  onLockAdmin: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  state,
  onAdminAction,
  onConsumeQuestion,
  onConsumeGkPair,
  onPostStageScore,
  onLockAdmin,
}) => {
  const [adminView, setAdminView] = useState<'control' | 'stage'>('control');
  const activeRounds = useMemo(
    () => getActiveOrderedRounds(state.surpriseElementEnabled, state.enabledRounds),
    [state.surpriseElementEnabled, state.enabledRounds]
  );

  const [inspectRoundId, setInspectRoundId] = useState<RoundId>('rampWalk');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted'>('all');
  const [ageGroupFilter, setAgeGroupFilter] = useState<0 | 1 | 2 | 3>(0);
  const [editingTarget, setEditingTarget] = useState<{
    judgeId: JudgeId;
    coupleNo: number;
    values: Partial<Record<ScoreField, number>>;
  } | null>(null);
  const [confirmResetPool, setConfirmResetPool] = useState(false);
  const [confirmResetGkPool, setConfirmResetGkPool] = useState(false);
  const [showFullResetGkBox, setShowFullResetGkBox] = useState(false);
  const [fullResetGkPass, setFullResetGkPass] = useState('');
  const [fullResetGkErr, setFullResetGkErr] = useState<string | null>(null);
  const [showFullResetRapidBox, setShowFullResetRapidBox] = useState(false);
  const [fullResetRapidPass, setFullResetRapidPass] = useState('');
  const [fullResetRapidErr, setFullResetRapidErr] = useState<string | null>(null);
  const [resetAllStep, setResetAllStep] = useState<0 | 1 | 2 | 3>(0);
  const [resetAllPass, setResetAllPass] = useState('');
  const [resetAllErr, setResetAllErr] = useState<string | null>(null);
  const [resetAllBusy, setResetAllBusy] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const roundMeta = activeRounds.find((r) => r.id === inspectRoundId) ?? activeRounds[0];
  const eligibleCouples = useMemo(
    () => getEligibleCouplesForRound(state, roundMeta.id),
    [state, roundMeta.id]
  );
  const primaryRows = useMemo(() => getPrimaryTableRows(state), [state]);
  const top10Set = useMemo(() => new Set(getEffectiveTop10CoupleNos(state)), [state]);

  const judgePendingCounts = useMemo(() => {
    return JUDGES.map((j) => {
      const pendingNos = eligibleCouples
        .filter((c) => !getEntry(state, j.id, roundMeta.id, c.srNo).isSubmitted)
        .map((c) => c.srNo);
      return {
        judge: j,
        submittedCount: eligibleCouples.length - pendingNos.length,
        pendingNos,
      };
    });
  }, [eligibleCouples, state, roundMeta.id]);

  const filteredCouples = useMemo(() => {
    return eligibleCouples.filter((c) => {
      if (ageGroupFilter !== 0 && getCoupleBatchStyle(c.srNo).groupIndex !== ageGroupFilter) {
        return false;
      }
      const allSub = JUDGES.every(
        (j) => getEntry(state, j.id, roundMeta.id, c.srNo).isSubmitted
      );
      if (statusFilter === 'pending' && allSub) return false;
      if (statusFilter === 'submitted' && !allSub) return false;
      return true;
    });
  }, [eligibleCouples, state, roundMeta.id, statusFilter, ageGroupFilter]);

  const notify = (msg: string) => {
    setBannerMsg(msg);
    window.setTimeout(() => setBannerMsg(null), 2800);
  };

  const openSilentEditor = (judgeId: JudgeId, coupleNo: number) => {
    const entry = getEntry(state, judgeId, roundMeta.id, coupleNo);
    const initial: Partial<Record<ScoreField, number>> = {};
    roundMeta.criteria.forEach((c) => {
      initial[c.key] =
        entry.isSubmitted && entry.submitted
          ? entry.submitted[c.key] ?? 0
          : entry.draft[c.key] ?? 0;
    });
    setEditingTarget({ judgeId, coupleNo, values: initial });
  };

  const handleSaveSilentEdit = async () => {
    if (!editingTarget) return;
    const res = await onAdminAction('silent-edit', {
      judgeId: editingTarget.judgeId,
      roundId: roundMeta.id,
      coupleNo: editingTarget.coupleNo,
      values: editingTarget.values,
      markSubmitted: true,
    });
    if (res.ok) {
      setEditingTarget(null);
      notify(
        `Silently updated ${editingTarget.judgeId} marks for Couple #${editingTarget.coupleNo}.`
      );
    }
  };

  return (
    <div className="w-full px-4 sm:px-5 py-5 sm:py-4 space-y-5">
      {/* Exclusive Admin Hero & Sub-Tabs (Ordered Sequentially) */}
      <section className="gala-surface rounded-2xl p-4 sm:p-5 border-2 border-amber-400/60 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-slate-950 shrink-0 shadow-lg">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Exclusive Organizer Control Panel
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                Admin Command Center, Stage &amp; Quiz Console
              </h1>
              <p className="text-xs text-slate-300">
                Chronological control: Primary (R1–R5) → GF1 → GF2 → Final Rapid Fire → Surprise Element (Last).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const tok = getSavedAuthToken('admin') || '';
                window.location.href = `/api/export.csv?token=${encodeURIComponent(tok)}`;
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onLockAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-950/75 border border-red-400/50 text-red-200 font-bold text-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              Lock Admin
            </button>
          </div>
        </div>

        {/* Admin Sub-View Buttons */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAdminView('control')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border transition ${
              adminView === 'control'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 border-amber-200 shadow'
                : 'bg-[#07164D] text-white border-amber-400/35 hover:border-amber-400'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            Verifier, Silent Editor, Audit History &amp; Round Control
          </button>

          <button
            type="button"
            onClick={() => setAdminView('stage')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border transition ${
              adminView === 'stage'
                ? 'bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 border-orange-200 shadow'
                : 'bg-[#07164D] text-amber-200 border-orange-400/45 hover:border-orange-400'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Stage &amp; Quizzes (R2 Intro → R3 GK → R4 Hunar → GF1 → GF2 → Final Rapid Fire)
          </button>
        </div>
      </section>

      {bannerMsg && (
        <div className="rounded-xl px-4 py-2.5 bg-emerald-950/90 border border-emerald-400/60 text-xs sm:text-sm font-semibold text-emerald-200">
          {bannerMsg}
        </div>
      )}

      {adminView === 'stage' ? (
        <StageHub
          state={state}
          onConsumeQuestion={onConsumeQuestion}
          onConsumeGkPair={onConsumeGkPair}
          onResetGkPool={async () => {
            await onAdminAction('reset-gk-pool', {});
            notify('GK + Logic Question Pool cleared (0 / 26 Asked).');
          }}
          onFullResetGk={async (passcode: string) => {
            const res = await onAdminAction('reset-gk-full', { passcode });
            if (res.ok) {
              notify('GK Quiz Full Reset complete: Pool + All GK Couple Scores cleared (other rounds untouched).');
            }
            return res;
          }}
          onFullResetRapidFire={async (passcode: string) => {
            const res = await onAdminAction('reset-rapid-full', { passcode });
            if (res.ok) {
              notify('Rapid Fire Full Reset complete: Pool + All Rapid Fire Couple Scores cleared (other rounds untouched).');
            }
            return res;
          }}
          onPostStageScore={onPostStageScore}
        />
      ) : (
        <>
          {/* Live / Upcoming Round Controller + Audience Table Switcher */}
          <section className="gala-surface rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Flame className="w-5 h-5 text-amber-400" />
                  Live / Upcoming Round Sequence Controller
                </h2>
                <p className="text-xs text-slate-300">
                  Ordered strictly: Primary (R1–R5) → GF1 Match Following → GF2 Dance Pe Chance → Final Rapid Fire → Surprise Element (Last).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Switch Audience View Between Primary Table (23) & Exclusive Grand Finale Table (Top 10 Only) */}
                <div className="inline-flex rounded-xl bg-[#030A26] p-1 border border-amber-400/40 text-xs">
                  <button
                    type="button"
                    onClick={async () => {
                      await onAdminAction('audience-table-mode', { mode: 'primary' });
                      notify('Audience screen switched to Primary Selection Table (#1–#23).');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition ${
                      state.audienceTableMode === 'primary'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-white hover:text-amber-300'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Audience: Primary Table
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onAdminAction('audience-table-mode', { mode: 'finale' });
                      notify('Audience screen switched to EXCLUSIVE Grand Finale Table (Top 10 only).');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition ${
                      state.audienceTableMode === 'finale'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-emerald-200 hover:text-white'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    Audience: Exclusive Finale Table
                  </button>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const nextUnlockAll = !state.allRoundsUnlocked;
                    await onAdminAction('round-unlock', { allRoundsUnlocked: nextUnlockAll });
                    notify(
                      nextUnlockAll
                        ? 'ALL ROUNDS UNLOCKED! Unsubmitted data locks bypassed — Judges can score any round immediately.'
                        : 'Restored strict unsubmitted-data round locks.'
                    );
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition ${
                    state.allRoundsUnlocked
                      ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow'
                      : 'bg-cyan-950/60 text-cyan-200 border-cyan-400/50 hover:bg-cyan-400 hover:text-slate-950'
                  }`}
                >
                  {state.allRoundsUnlocked ? (
                    <Unlock className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  {state.allRoundsUnlocked ? 'All Rounds Unlocked (Click to Re-Lock)' : 'Unlock All Rounds'}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await onAdminAction('round-status', { setAllPrimaryLive: true });
                    notify('All 5 Primary Rounds (R1–R5) set to Live Now!');
                  }}
                  className="px-3 py-2 rounded-xl bg-[#081A5C] border border-amber-400/50 text-amber-200 text-xs font-extrabold hover:bg-amber-400 hover:text-slate-950 transition"
                >
                  All Primary Live
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await onAdminAction('surprise-toggle', {
                      enabled: !state.surpriseElementEnabled,
                    });
                    notify(
                      !state.surpriseElementEnabled
                        ? 'Surprise Element Round (Real Se Real Talk — AFTER Rapid Fire) ENABLED!'
                        : 'Surprise Element Round disabled.'
                    );
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition ${
                    state.surpriseElementEnabled
                      ? 'bg-amber-400 text-slate-950 border-amber-200 shadow'
                      : 'bg-[#081A5C] text-amber-200 border-amber-400/45 hover:border-amber-400'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Surprise (Last): {state.surpriseElementEnabled ? 'ON (200)' : 'OFF'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void onAdminAction('hide-ranks', {
                      hideRanksOnViewer: !state.hideRanksOnViewer,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                    state.hideRanksOnViewer
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-[#081A5C] border-slate-500 text-white'
                  }`}
                >
                  {state.hideRanksOnViewer ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                  {state.hideRanksOnViewer ? 'Ranks Hidden' : 'Ranks Visible'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
              {ROUNDS.map((r) => {
                const st = state.roundStatuses[r.id];
                const enabled = isRoundEnabled(state, r.id);
                const strictGateState = checkRoundUnlockGate(
                  { ...state, allRoundsUnlocked: false, unlockedRounds: { ...state.unlockedRounds, [r.id]: false } },
                  r.id
                );
                const isExplicitUnlocked = Boolean(state.unlockedRounds?.[r.id]);
                const effectiveUnlocked = isRoundUnlockedOverride(state, r.id);
                return (
                  <div
                    key={r.id}
                    className={`rounded-xl p-3 border space-y-2 transition ${
                      !enabled
                        ? 'bg-[#030719] border-red-500/35 opacity-75'
                        : 'bg-[#040D32] border-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-white truncate">{r.shortName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          !enabled
                            ? 'bg-red-500/20 text-red-300 border border-red-400/40'
                            : st === 'live'
                            ? 'bg-amber-400 text-slate-950'
                            : st === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                        }`}
                      >
                        {!enabled ? 'Disabled' : st}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">{r.numberLabel}</span>
                      {enabled && (
                        <span
                          className={`font-bold ${
                            effectiveUnlocked
                              ? 'text-cyan-300'
                              : !strictGateState.allowed
                              ? 'text-amber-300'
                              : 'text-emerald-300'
                          }`}
                        >
                          {effectiveUnlocked
                            ? 'Unlocked'
                            : !strictGateState.allowed
                            ? 'Locked (Pending)'
                            : 'Open'}
                        </span>
                      )}
                    </div>

                    {/* Exclusive Rights: Enable/Disable + Unlock Round (GK & Rapid Fire Always Open!) */}
                    {ALWAYS_OPEN_ROUNDS.includes(r.id) ? (
                      <div className="py-1 px-2 rounded bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 text-[10px] font-extrabold text-center">
                        Always Open • Universal Time
                      </div>
                    ) : (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onAdminAction('round-enable', {
                              roundId: r.id,
                              enabled: !enabled,
                            });
                            notify(`${r.shortName} ${!enabled ? 'ENABLED' : 'DISABLED'}.`);
                          }}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded text-[10px] font-extrabold border ${
                            enabled
                              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500 hover:text-slate-950'
                              : 'bg-red-950/70 border-red-400/50 text-red-200 hover:bg-emerald-500 hover:text-slate-950'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {enabled ? 'Enabled' : 'Disabled'}
                        </button>

                        <button
                          type="button"
                          disabled={!enabled || state.allRoundsUnlocked}
                          onClick={async () => {
                            await onAdminAction('round-unlock', {
                              roundId: r.id,
                              unlocked: !isExplicitUnlocked,
                            });
                            notify(
                              !isExplicitUnlocked
                                ? `${r.shortName} UNLOCKED (Bypassed unsubmitted-data gate).`
                                : `${r.shortName} restored to strict submission lock.`
                            );
                          }}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded text-[10px] font-extrabold border disabled:opacity-60 ${
                            effectiveUnlocked
                              ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                              : 'bg-[#081A5C] border-cyan-400/45 text-cyan-200 hover:bg-cyan-400 hover:text-slate-950'
                          }`}
                        >
                          {effectiveUnlocked ? (
                            <Unlock className="w-3 h-3" />
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                          {state.allRoundsUnlocked
                            ? 'Unlocked'
                            : isExplicitUnlocked
                            ? 'Unlocked'
                            : 'Unlock'}
                        </button>
                      </div>
                    )}

                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={!enabled}
                        onClick={() =>
                          void onAdminAction('round-status', {
                            roundId: r.id,
                            status: 'live',
                            setExclusiveLive: false,
                          })
                        }
                        className={`flex-1 py-1 px-1.5 rounded text-[11px] font-bold border disabled:opacity-45 ${
                          st === 'live'
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-amber-400/15 border-amber-400/40 text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                        }`}
                      >
                        Live
                      </button>
                      <button
                        type="button"
                        disabled={!enabled}
                        onClick={() =>
                          void onAdminAction('round-status', {
                            roundId: r.id,
                            status: 'completed',
                            setExclusiveLive: false,
                          })
                        }
                        className={`py-1 px-2 rounded text-[11px] font-bold border disabled:opacity-45 ${
                          st === 'completed'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                            : 'bg-emerald-950 border-emerald-500/40 text-emerald-300'
                        }`}
                      >
                        Done
                      </button>
                      <button
                        type="button"
                        disabled={!enabled}
                        onClick={() =>
                          void onAdminAction('round-status', {
                            roundId: r.id,
                            status: 'upcoming',
                            setExclusiveLive: false,
                          })
                        }
                        className={`py-1 px-2 rounded text-[11px] font-bold border disabled:opacity-45 ${
                          st === 'upcoming'
                            ? 'bg-sky-500 text-slate-950 border-sky-300'
                            : 'bg-slate-900 border-slate-600 text-slate-200'
                        }`}
                      >
                        Up
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Exclusive GK + Logic Pool Reset, Rapid Fire Pool Reset & Category-Balanced Top 10 */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="gala-surface rounded-2xl p-4 sm:p-5 space-y-3 border border-amber-400/50">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-white flex items-center gap-2 text-sm sm:text-base">
                  <RefreshCw className="w-4 h-4 text-amber-400" />
                  GK + Logic Pool
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#040B27] border border-white/15 text-xs font-bold text-amber-300">
                  {(state.usedGkPairNos || []).length} / 26 Asked
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Sets #1–#22 draw randomly first, then #23–#26 follow serially • zero-repeat until reset. Use Full Reset (password required) to clear GK member scores cleanly.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {!confirmResetGkPool ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetGkPool(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs hover:brightness-105"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Pool Only ({(state.usedGkPairNos || []).length})
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await onAdminAction('reset-gk-pool', {});
                        setConfirmResetGkPool(false);
                        notify('GK + Logic Question Pool cleared (0 / 26 Asked).');
                      }}
                      className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs"
                    >
                      Confirm Pool Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetGkPool(false)}
                      className="px-2.5 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowFullResetGkBox((v) => !v);
                    setFullResetGkErr(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-950/90 border border-red-400/65 text-red-200 font-extrabold text-xs hover:bg-red-600 hover:text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Full Reset (Pool + GK Scores)
                </button>
              </div>

              {showFullResetGkBox && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFullResetGkErr(null);
                    const res = await onAdminAction('reset-gk-full', { passcode: fullResetGkPass });
                    if (!res.ok) {
                      setFullResetGkErr(res.error || 'Incorrect password.');
                      return;
                    }
                    setShowFullResetGkBox(false);
                    setFullResetGkPass('');
                    notify('GK Quiz Full Reset complete: Pool + All GK Couple Scores cleared.');
                  }}
                  className="p-3 rounded-xl bg-[#030A26] border border-red-400/55 space-y-2"
                >
                  <div className="text-[11px] font-bold text-red-300">
                    Enter Admin Password to reset GK Pool + all GK Couple Scores (other rounds stay intact):
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      value={fullResetGkPass}
                      onChange={(e) => setFullResetGkPass(e.target.value)}
                      placeholder="Admin password..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#02071A] border border-amber-400/45 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-extrabold"
                    >
                      Verify &amp; Reset
                    </button>
                  </div>
                  {fullResetGkErr && (
                    <div className="text-[11px] font-bold text-red-300">{fullResetGkErr}</div>
                  )}
                </form>
              )}
            </div>

            <div className="gala-surface rounded-2xl p-4 sm:p-5 space-y-3 border border-amber-400/40">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-white flex items-center gap-2 text-sm sm:text-base">
                  <RefreshCw className="w-4 h-4 text-amber-400" />
                  Rapid Fire Pool
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#040B27] border border-white/15 text-xs font-bold text-amber-300">
                  {state.usedQuizQuestionIds.length} / 120 Asked
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Asked questions never repeat across reloads until you click <strong>Reset the Pool</strong> here. Use Full Reset (password required) to clear Rapid Fire member scores cleanly.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {!confirmResetPool ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetPool(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs hover:brightness-105"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset the Pool ({state.usedQuizQuestionIds.length} Asked)
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await onAdminAction('reset-pool', {});
                        setConfirmResetPool(false);
                        notify('Rapid Fire Question Pool cleared (0 / 120 Asked).');
                      }}
                      className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs"
                    >
                      Confirm Pool Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetPool(false)}
                      className="px-2.5 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowFullResetRapidBox((v) => !v);
                    setFullResetRapidErr(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-950/90 border border-red-400/65 text-red-200 font-extrabold text-xs hover:bg-red-600 hover:text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Full Reset (Pool + Rapid Scores)
                </button>
              </div>

              {showFullResetRapidBox && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFullResetRapidErr(null);
                    const res = await onAdminAction('reset-rapid-full', { passcode: fullResetRapidPass });
                    if (!res.ok) {
                      setFullResetRapidErr(res.error || 'Incorrect password.');
                      return;
                    }
                    setShowFullResetRapidBox(false);
                    setFullResetRapidPass('');
                    notify('Rapid Fire Full Reset complete: Pool + All Rapid Fire Couple Scores cleared.');
                  }}
                  className="p-3 rounded-xl bg-[#030A26] border border-red-400/55 space-y-2"
                >
                  <div className="text-[11px] font-bold text-red-300">
                    Enter Admin Password to reset Rapid Fire Pool + all Rapid Fire Couple Scores (other rounds stay intact):
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      value={fullResetRapidPass}
                      onChange={(e) => setFullResetRapidPass(e.target.value)}
                      placeholder="Admin password..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#02071A] border border-amber-400/45 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-extrabold"
                    >
                      Verify &amp; Reset
                    </button>
                  </div>
                  {fullResetRapidErr && (
                    <div className="text-[11px] font-bold text-red-300">{fullResetRapidErr}</div>
                  )}
                </form>
              )}
            </div>

            {/* Category Balanced Top 10 Card: 3 (1-8) + 4 (9-17) + 3 (18-23) */}
            <div className="gala-surface rounded-2xl p-4 sm:p-5 space-y-3 border border-emerald-400/35">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-white flex items-center gap-2 text-sm sm:text-base">
                  <Trophy className="w-4 h-4 text-emerald-400" />
                  Top 10 Grand Finale Toppers (3 + 4 + 3)
                </h3>
                <button
                  type="button"
                  onClick={async () => {
                    await onAdminAction('top10', { mode: 'auto', lock: !state.top10Locked });
                    notify(
                      !state.top10Locked
                        ? 'Locked Top 10 (3 Fluorescent + 4 Red + 3 Blue) for Grand Finale!'
                        : 'Unlocked Top 10 auto-selection.'
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-extrabold shrink-0"
                >
                  {state.top10Locked ? 'Unlock Top 10' : 'Lock 3+4+3 Top 10'}
                </button>
              </div>
              <div className="space-y-1.5 text-xs">
                {AGE_GROUPS.map((grp) => {
                  const grpToppers = primaryRows
                    .filter((r) => r.ageGroupIndex === grp.id && top10Set.has(r.srNo))
                    .sort((a, b) => a.srNo - b.srNo);
                  return (
                    <div key={grp.id} className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-300 w-28">
                        {grp.shortLabel} ({grp.topperQuota}):
                      </span>
                      {grpToppers.map((r) => {
                        const batch = getCoupleBatchStyle(r.srNo);
                        return (
                          <span
                            key={r.srNo}
                            className={`px-2 py-0.5 rounded border text-xs font-bold ${batch.pillClass}`}
                            title={getFinaleCoupleDisplayName(r.srNo, r.name)}
                          >
                            #{r.srNo} {getFinaleCoupleDisplayName(r.srNo, r.name)} ({r.primaryTotal})
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Exclusive Danger Zone: Whole-Website Reset Scores (2 Confirmations + Exclusive Admin Password) */}
          <section className="gala-surface rounded-2xl p-4 sm:p-5 border-2 border-red-500/75 bg-red-950/20 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-red-300 flex items-center gap-2 text-sm sm:text-base">
                  <span>💀</span>
                  Danger Zone — Make Website Brand New
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Permanently clears all 23 couples&apos; scores across every round, drafts, edit history, GK/Rapid Fire pools, and Top 10 locks. Requires 2 confirmations + Exclusive Admin Password.
                </p>
              </div>

              {resetAllStep === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setResetAllStep(1);
                    setResetAllPass('');
                    setResetAllErr(null);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 border-2 border-red-300/80 text-white font-extrabold text-sm shadow-[0_0_18px_rgba(239,68,68,0.45)] transition shrink-0 cursor-pointer"
                >
                  <span>💀</span>
                  Reset Scores
                </button>
              )}
            </div>

            {resetAllStep === 1 && (
              <div className="rounded-xl p-4 bg-[#0B0410] border-2 border-red-500/80 space-y-3">
                <div className="text-xs sm:text-sm font-extrabold text-red-200">
                  💀 Confirmation 1 of 2 — Are you sure you want to reset ALL scores and make the entire website brand new?
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setResetAllStep(2)}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs cursor-pointer"
                  >
                    Yes, Confirm (1/2) →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetAllStep(0);
                      setResetAllErr(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {resetAllStep === 2 && (
              <div className="rounded-xl p-4 bg-[#140509] border-2 border-red-400 space-y-3">
                <div className="text-xs sm:text-sm font-extrabold text-red-200">
                  💀 Confirmation 2 of 2 (Final Warning) — Every judge submission, stage quiz record, question pool, and edit history entry will be permanently erased. Continue?
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResetAllStep(3);
                      setResetAllPass('');
                      setResetAllErr(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 border border-white/40 text-white font-extrabold text-xs cursor-pointer"
                  >
                    Yes, Confirm Again (2/2) →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetAllStep(0);
                      setResetAllErr(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {resetAllStep === 3 && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setResetAllErr(null);
                  setResetAllBusy(true);
                  const res = await onAdminAction('reset-all-scores', {
                    confirmStep1: true,
                    confirmStep2: true,
                    passcode: resetAllPass,
                  });
                  setResetAllBusy(false);
                  if (!res.ok) {
                    setResetAllErr(res.error || 'Incorrect Exclusive Admin Password!');
                    return;
                  }
                  setResetAllStep(0);
                  setResetAllPass('');
                  setEditingTarget(null);
                  setInspectRoundId('rampWalk');
                  notify('💀 Website Reset Complete! All scores, pools, and history wiped — brand new!');
                }}
                className="rounded-xl p-4 bg-[#170408] border-2 border-red-400 space-y-2.5"
              >
                <div className="text-xs sm:text-sm font-extrabold text-red-200">
                  💀 Step 3 of 3 — Enter Exclusive Admin Password to Reset Whole Website Brand New:
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="password"
                    autoFocus
                    value={resetAllPass}
                    onChange={(e) => setResetAllPass(e.target.value)}
                    placeholder="Enter Exclusive Admin password..."
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[#040B27] border border-red-400/70 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-red-300"
                  />
                  <button
                    type="submit"
                    disabled={resetAllBusy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 border border-red-300 text-white font-extrabold text-xs disabled:opacity-60 cursor-pointer"
                  >
                    <span>💀</span>
                    {resetAllBusy ? 'Resetting...' : 'Verify Password & Reset Scores'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetAllStep(0);
                      setResetAllPass('');
                      setResetAllErr(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                  >
                    Cancel
                  </button>
                </div>
                {resetAllErr && (
                  <div className="text-xs font-extrabold text-red-300">{resetAllErr}</div>
                )}
              </form>
            )}
          </section>

          {/* Pending Verifier & Silent Editor Matrix */}
          <section className="gala-surface rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-amber-400" />
                  Judges&apos; Submission Verifier &amp; Silent Score Editor (Admin Exclusive)
                </h2>
                <p className="text-xs text-slate-300">
                  Private to Admin only: inspect per-judge pending vs submitted marks and silently edit scores.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={inspectRoundId}
                  onChange={(e) => {
                    setInspectRoundId(e.target.value as RoundId);
                    setEditingTarget(null);
                  }}
                  className="px-3 py-2 rounded-xl bg-[#030A26] border border-amber-400/45 text-xs sm:text-sm font-bold text-white"
                >
                  {activeRounds.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>

                <div className="inline-flex rounded-xl bg-[#030A26] p-1 border border-slate-700 text-xs">
                  <button
                    type="button"
                    onClick={() => setAgeGroupFilter(0)}
                    className={`px-2 py-1 rounded-lg font-bold ${
                      ageGroupFilter === 0 ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    All
                  </button>
                  {AGE_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setAgeGroupFilter(g.id)}
                      className={`px-2 py-1 rounded-lg font-bold ${
                        ageGroupFilter === g.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      {g.min}–{g.max}
                    </button>
                  ))}
                </div>

                <div className="inline-flex rounded-xl bg-[#030A26] p-1 border border-slate-700 text-xs">
                  {(['all', 'pending', 'submitted'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setStatusFilter(k)}
                      className={`px-2.5 py-1 rounded-lg font-bold capitalize ${
                        statusFilter === k ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {judgePendingCounts.map(({ judge, submittedCount, pendingNos }) => (
                <div
                  key={judge.id}
                  className={`rounded-xl p-3 bg-[#040D32] border ${judge.borderClass} flex items-center justify-between gap-2`}
                >
                  <div>
                    <div className="text-xs font-bold text-white">{judge.name}</div>
                    <div className="text-[11px] text-slate-300">
                      {pendingNos.length === 0 ? (
                        <span className="text-emerald-300 font-semibold">All Submitted ✓</span>
                      ) : (
                        <span className="text-amber-300">
                          Pending ({pendingNos.length}):{' '}
                          {pendingNos.slice(0, 6).map((n) => `#${n}`).join(', ')}
                          {pendingNos.length > 6 ? '...' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-sm font-extrabold text-amber-300 tabular-nums">
                    {submittedCount}/{eligibleCouples.length}
                  </div>
                </div>
              ))}
            </div>

            {judgePendingCounts.some((j) => j.pendingNos.length > 0) && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    await onAdminAction('submit-pending-zero', { roundId: roundMeta.id });
                    notify(`Submitted all remaining pending drafts for ${roundMeta.name}.`);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/50 text-xs font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950 transition"
                >
                  Submit All Pending Drafts in {roundMeta.shortName}
                </button>
              </div>
            )}

            {editingTarget && (
              <div className="rounded-2xl p-4 bg-[#071A5E] border-2 border-amber-400 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-extrabold text-white">
                    Silent Edit • {JUDGES.find((j) => j.id === editingTarget.judgeId)?.name} • Couple #
                    {editingTarget.coupleNo} ({roundMeta.shortName})
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingTarget(null)}
                    className="p-1 rounded bg-slate-800 text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div
                  className={`grid gap-3 ${
                    roundMeta.criteria.length === 1
                      ? 'grid-cols-1 max-w-md'
                      : roundMeta.criteria.length === 2
                      ? 'grid-cols-1 sm:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-3'
                  }`}
                >
                  {roundMeta.criteria.map((c) => (
                    <TenTableScoreBox
                      key={c.key}
                      field={c.key}
                      value={editingTarget.values[c.key] ?? 0}
                      onChange={(v) =>
                        setEditingTarget((prev) =>
                          prev ? { ...prev, values: { ...prev.values, [c.key]: v } } : null
                        )
                      }
                    />
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingTarget(null)}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveSilentEdit()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs"
                  >
                    <Save className="w-4 h-4" />
                    Save Silently &amp; Publish
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-amber-400/25">
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="bg-[#051142] text-xs uppercase tracking-wider text-amber-300 border-b border-amber-400/25">
                    <th className="py-2.5 px-3">Sr.No.</th>
                    <th className="py-2.5 px-3">Couple Name</th>
                    {JUDGES.map((j) => (
                      <th key={j.id} className="py-2.5 px-3 text-center">
                        {j.name}
                      </th>
                    ))}
                    <th className="py-2.5 px-4 text-right bg-black/50 text-white">Round Submitted Sum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-sm">
                  {filteredCouples.map((c) => {
                    const batch = getCoupleBatchStyle(c.srNo);
                    let roundSubSum = 0;
                    let anySub = false;
                    return (
                      <tr key={c.srNo} className={`hover:bg-white/[0.03] bg-[#040D32]/85 ${batch.rowAccentClass}`}>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded font-extrabold text-xs border ${batch.pillClass}`}>
                            #{c.srNo}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            key={`${c.srNo}-${c.name}`}
                            type="text"
                            defaultValue={c.name}
                            onBlur={(e) => {
                              if (e.target.value !== c.name) {
                                void onAdminAction('couple', {
                                  op: 'rename',
                                  srNo: c.srNo,
                                  name: e.target.value,
                                });
                              }
                            }}
                            placeholder={OFFICIAL_COUPLE_NAMES[c.srNo] || `Couple #${c.srNo}`}
                            className="px-2 py-1 rounded bg-[#02071A] border border-slate-700 text-xs text-white w-48"
                          />
                        </td>
                        {JUDGES.map((j) => {
                          const entry = getEntry(state, j.id, roundMeta.id, c.srNo);
                          const subVal = getSubmittedRoundScore(state, j.id, roundMeta.id, c.srNo);
                          const draftVal = getDraftRoundScore(entry, roundMeta.id);
                          if (subVal !== null) {
                            roundSubSum += subVal;
                            anySub = true;
                          }
                          return (
                            <td key={j.id} className="py-2 px-3 text-center">
                              <div className="inline-flex items-center gap-2">
                                {subVal !== null ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-extrabold">
                                    <CheckCircle2 className="w-3 h-3" />
                                    {subVal}
                                  </span>
                                ) : entry.pendingMatchScore !== null && entry.pendingMatchScore !== undefined ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-950/75 border border-sky-400/55 text-sky-200 text-xs font-semibold">
                                    <Clock className="w-3 h-3" />
                                    Waiting Match ({entry.pendingMatchScore})
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/40 text-amber-200 text-xs font-semibold">
                                    <Clock className="w-3 h-3" />
                                    Pending{draftVal !== 0 ? ` (Draft: ${draftVal})` : ''}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openSilentEditor(j.id, c.srNo)}
                                  className="p-1 rounded bg-[#02071A] border border-slate-600 text-slate-300 hover:border-amber-400 hover:text-amber-300"
                                  title={`Silent Edit ${j.shortName} marks`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          );
                        })}
                        <td className="py-2 px-4 text-right bg-black/50 font-extrabold text-amber-300 tabular-nums">
                          {anySub ? roundSubSum : 'Pending'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Exclusive Edit History Log */}
          <section className="gala-surface rounded-2xl p-4 sm:p-5 space-y-3 border border-amber-400/40">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <History className="w-5 h-5 text-amber-400" />
                  Exclusive Edit Marks History Log
                </h2>
                <p className="text-xs text-slate-300">
                  Audit trail visible strictly inside this locked Admin Panel.
                </p>
              </div>
              <span className="text-xs font-bold text-amber-300">
                {(state.editHistory || []).length} Edits Recorded
              </span>
            </div>

            {(state.editHistory || []).length === 0 ? (
              <div className="rounded-xl p-6 bg-[#030A26] border border-white/10 text-center text-xs text-slate-400">
                No post-submission mark edits have occurred yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/15 max-h-96 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[#051142] text-amber-300 uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Time</th>
                      <th className="py-2.5 px-3">Edited By</th>
                      <th className="py-2.5 px-3">Judge Sheet</th>
                      <th className="py-2.5 px-3">Couple</th>
                      <th className="py-2.5 px-3">Round &amp; Criterion</th>
                      <th className="py-2.5 px-3 text-right">Old → New Marks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 bg-[#040D32]/90">
                    {(state.editHistory || []).map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2 px-3 text-slate-300 whitespace-nowrap">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="py-2 px-3 font-bold text-amber-200">{ev.actor}</td>
                        <td className="py-2 px-3 text-white">{ev.judgeName}</td>
                        <td className="py-2 px-3 font-bold text-amber-300">#{ev.coupleNo}</td>
                        <td className="py-2 px-3 text-slate-200">
                          {ev.roundName} • <strong>{ev.fieldLabel}</strong>
                        </td>
                        <td className="py-2 px-3 text-right font-extrabold tabular-nums">
                          <span className="text-red-300">{ev.oldValue}</span>
                          <span className="mx-1.5 text-slate-400">→</span>
                          <span className="text-emerald-300">{ev.newValue}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
