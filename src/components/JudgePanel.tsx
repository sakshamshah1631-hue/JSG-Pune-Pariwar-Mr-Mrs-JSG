import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Edit3,
  Hash,
  Lock,
  LogOut,
  Search,
  Send,
  ShieldAlert,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import { EventState, JudgeId, RoundId, ScoreField } from '../types/event';
import { AGE_GROUPS, JUDGES, getActiveOrderedRounds } from '../data/eventConfig';
import {
  COMBO_ROUND_IDS,
  checkCoupleRoundAccess,
  checkRoundUnlockGate,
  getCoupleBatchStyle,
  getEligibleCouplesForRound,
  getEntry,
  getFinaleCoupleDisplayName,
  getSubmittedRoundScore,
  isRoundUnlockedOverride,
} from '../lib/scoring';
import { TenTableScoreBox } from './TenTableScoreBox';

interface JudgePanelProps {
  judgeId: JudgeId;
  state: EventState;
  onDraftChange: (
    judgeId: JudgeId,
    roundId: RoundId,
    coupleNo: number,
    field: ScoreField,
    value: number
  ) => Promise<void>;
  onSubmitCouple: (
    judgeId: JudgeId,
    roundId: RoundId,
    coupleNo: number,
    values: Partial<Record<ScoreField, number>>
  ) => Promise<{
    ok: boolean;
    error?: string;
    consensusPending?: boolean;
    consensusSynced?: boolean;
    matchMismatch?: boolean;
  }>;
  onToggleEditMode: (
    judgeId: JudgeId,
    roundId: RoundId,
    coupleNo: number,
    isEditing: boolean
  ) => Promise<void>;
  onLockPanel: () => void;
}

export const JudgePanel: React.FC<JudgePanelProps> = ({
  judgeId,
  state,
  onDraftChange,
  onSubmitCouple,
  onToggleEditMode,
  onLockPanel,
}) => {
  const judge = JUDGES.find((j) => j.id === judgeId) ?? JUDGES[0];
  const activeRounds = useMemo(
    () => getActiveOrderedRounds(state.surpriseElementEnabled, state.enabledRounds),
    [state.surpriseElementEnabled, state.enabledRounds]
  );

  // Determine the next active (unlocked + unsubmitted) Couple & Round for smooth Combo entry progression
  const nextActiveTarget = useMemo(() => {
    for (const couple of state.couples) {
      for (const rId of COMBO_ROUND_IDS) {
        if (!activeRounds.some((ar) => ar.id === rId)) continue;
        const entry = getEntry(state, judgeId, rId, couple.srNo);
        const access = checkCoupleRoundAccess(state, judgeId, rId, couple.srNo);
        if (!entry.isSubmitted && access.allowed) {
          return { roundId: rId, coupleNo: couple.srNo };
        }
      }
    }
    for (const r of activeRounds.filter((x) => !COMBO_ROUND_IDS.includes(x.id))) {
      const gate = checkRoundUnlockGate(state, r.id);
      if (!gate.allowed) continue;
      for (const couple of getEligibleCouplesForRound(state, r.id)) {
        const entry = getEntry(state, judgeId, r.id, couple.srNo);
        const access = checkCoupleRoundAccess(state, judgeId, r.id, couple.srNo);
        if (!entry.isSubmitted && access.allowed) {
          return { roundId: r.id, coupleNo: couple.srNo };
        }
      }
    }
    return null;
  }, [state, judgeId, activeRounds]);

  const [selectedRoundId, setSelectedRoundId] = useState<RoundId>(
    nextActiveTarget?.roundId ?? activeRounds[0]?.id ?? 'rampWalk'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [ageGroupFilter, setAgeGroupFilter] = useState<0 | 1 | 2 | 3>(0);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted'>('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const [localDraftOverrides, setLocalDraftOverrides] = useState<
    Record<string, Partial<Record<ScoreField, number>>>
  >({});

  useEffect(() => {
    const anyServerDraftOrSub = activeRounds.some((r) =>
      state.couples.some((c) => {
        const e = getEntry(state, judgeId, r.id, c.srNo);
        if (e.isSubmitted || (e.pendingMatchScore !== null && e.pendingMatchScore !== undefined)) return true;
        return r.criteria.some((cr) => (e.draft?.[cr.key] ?? 0) !== 0);
      })
    );
    if (!anyServerDraftOrSub) {
      setLocalDraftOverrides({});
    }
  }, [state, judgeId, activeRounds]);

  useEffect(() => {
    if (activeRounds.length > 0 && !activeRounds.some((r) => r.id === selectedRoundId)) {
      setSelectedRoundId(activeRounds[0].id);
    }
  }, [activeRounds, selectedRoundId]);

  const roundMeta = activeRounds.find((r) => r.id === selectedRoundId) ?? activeRounds[0];
  const macroGate = useMemo(
    () => checkRoundUnlockGate(state, roundMeta.id),
    [state, roundMeta.id]
  );

  const eligibleCouples = useMemo(
    () => getEligibleCouplesForRound(state, roundMeta.id),
    [state, roundMeta.id]
  );

  const submittedCountInRound = useMemo(
    () =>
      eligibleCouples.filter(
        (c) => getEntry(state, judgeId, roundMeta.id, c.srNo).isSubmitted
      ).length,
    [state, judgeId, roundMeta.id, eligibleCouples]
  );

  const filteredCouples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return eligibleCouples.filter((c) => {
      if (ageGroupFilter !== 0) {
        if (getCoupleBatchStyle(c.srNo).groupIndex !== ageGroupFilter) return false;
      }
      const entry = getEntry(state, judgeId, roundMeta.id, c.srNo);
      if (statusFilter === 'pending' && entry.isSubmitted) return false;
      if (statusFilter === 'submitted' && !entry.isSubmitted) return false;
      if (!q) return true;
      const displayName =
        roundMeta.stage === 'finale'
          ? getFinaleCoupleDisplayName(c.srNo, c.name)
          : c.name || '';
      return (
        String(c.srNo) === q ||
        String(c.srNo).includes(q) ||
        displayName.toLowerCase().includes(q)
      );
    });
  }, [eligibleCouples, state, judgeId, roundMeta.id, ageGroupFilter, statusFilter, searchQuery]);

  const draftKey = (srNo: number) => `${roundMeta.id}_${srNo}`;

  const getCurrentCardValues = (srNo: number): Partial<Record<ScoreField, number>> => {
    const entry = getEntry(state, judgeId, roundMeta.id, srNo);
    if (entry.isSubmitted && !entry.isEditing && entry.submitted) {
      return entry.submitted;
    }
    return {
      ...entry.draft,
      ...(localDraftOverrides[draftKey(srNo)] || {}),
    };
  };

  const handleFieldChange = async (srNo: number, field: ScoreField, val: number) => {
    setActionError(null);
    const access = checkCoupleRoundAccess(state, judgeId, roundMeta.id, srNo);
    const entry = getEntry(state, judgeId, roundMeta.id, srNo);
    if (!entry.isEditing && !access.allowed) {
      setActionError(access.message);
      return;
    }
    const key = draftKey(srNo);
    setLocalDraftOverrides((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), [field]: val },
    }));
    try {
      await onDraftChange(judgeId, roundMeta.id, srNo, field, val);
    } finally {
      setLocalDraftOverrides((prev) => {
        const cur = prev[key];
        if (!cur || !(field in cur)) return prev;
        const nextCard = { ...cur };
        delete nextCard[field];
        const next = { ...prev };
        if (Object.keys(nextCard).length === 0) delete next[key];
        else next[key] = nextCard;
        return next;
      });
    }
  };

  const handleClickSubmit = async (srNo: number) => {
    setActionError(null);
    const entry = getEntry(state, judgeId, roundMeta.id, srNo);
    if (!entry.isEditing) {
      const access = checkCoupleRoundAccess(state, judgeId, roundMeta.id, srNo);
      if (!access.allowed) {
        setActionError(access.message);
        return;
      }
    }

    const values = getCurrentCardValues(srNo);
    const res = await onSubmitCouple(judgeId, roundMeta.id, srNo, values);
    if (!res.ok) {
      setActionError(res.error || 'Could not submit score');
      return;
    }
    if (res.matchMismatch) {
      setActionError(
        `Couple #${srNo}: Score mismatch! Judges entered different scores — nothing was submitted or scored. All 3 judges must enter the EXACT SAME score.`
      );
    } else if (res.consensusPending) {
      setActionError(
        `Couple #${srNo}: Saved as Waiting for Other Judges — will submit & score once all 3 judges submit the exact same number.`
      );
    } else if (res.consensusSynced) {
      setActionError(null);
    }
    setLocalDraftOverrides((prev) => {
      const next = { ...prev };
      delete next[draftKey(srNo)];
      return next;
    });
  };

  const handleClickEdit = async (srNo: number) => {
    setActionError(null);
    setLocalDraftOverrides((prev) => {
      const next = { ...prev };
      delete next[draftKey(srNo)];
      return next;
    });
    await onToggleEditMode(judgeId, roundMeta.id, srNo, true);
  };

  const handleCancelEdit = async (srNo: number) => {
    setLocalDraftOverrides((prev) => {
      const next = { ...prev };
      delete next[draftKey(srNo)];
      return next;
    });
    await onToggleEditMode(judgeId, roundMeta.id, srNo, false);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Dedicated Judge Header */}
      <section className={`gala-surface rounded-2xl p-4 sm:p-5 border-2 ${judge.borderClass}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-slate-950 shrink-0 shadow-lg"
              style={{ backgroundColor: judge.accentHex }}
            >
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${judge.badgeBgClass}`}
                >
                  {judge.seatLabel} Private Panel
                </span>
                <span className="text-xs text-slate-300">
                  {isRoundUnlockedOverride(state, roundMeta.id) ? (
                    <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                      <Unlock className="w-3.5 h-3.5" />
                      Admin Override: Round Unlocked (Score any couple freely)
                    </span>
                  ) : (
                    <>
                      Sequential order <strong className="text-amber-300">#1 → #2 → ... → #23</strong> • 10-table marks • Submit unlocks next
                    </>
                  )}
                </span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                Judge: {judge.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {nextActiveTarget && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRoundId(nextActiveTarget.roundId);
                  setSearchQuery('');
                  setAgeGroupFilter(0);
                  setStatusFilter('all');
                  setActionError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs font-extrabold hover:bg-emerald-500 hover:text-slate-950 transition"
              >
                <Compass className="w-4 h-4" />
                Active: Couple #{nextActiveTarget.coupleNo} ({activeRounds.find((x) => x.id === nextActiveTarget.roundId)?.shortName})
              </button>
            )}

            <div className="rounded-xl px-3.5 py-1.5 bg-[#040B27] border border-white/15 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Submitted</div>
              <div className="text-base font-extrabold text-white tabular-nums">
                {submittedCountInRound}/{eligibleCouples.length}
              </div>
            </div>

            <button
              type="button"
              onClick={onLockPanel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-950/60 border border-red-500/45 text-xs font-bold text-red-200 hover:bg-red-900/60"
            >
              <LogOut className="w-3.5 h-3.5" />
              Lock Panel
            </button>
          </div>
        </div>

        {/* Round Switcher */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap gap-2">
          {activeRounds.map((r) => {
            const isSelected = selectedRoundId === r.id;
            const rGate = checkRoundUnlockGate(state, r.id);
            const isLive = state.roundStatuses[r.id] === 'live';

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedRoundId(r.id);
                  setActionError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                  isSelected
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 border-amber-200 shadow-md'
                    : !rGate.allowed
                    ? 'bg-[#05103B] text-slate-200 border-amber-400/25 hover:border-amber-400/50'
                    : 'bg-[#081A5C] text-white border-amber-400/35 hover:border-amber-400'
                }`}
              >
                {!rGate.allowed && <Lock className="w-3 h-3 text-amber-400" />}
                <span>{r.shortName}</span>
                {isLive && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-red-600 animate-ping' : 'bg-emerald-400 animate-pulse'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 bg-red-950/95 border-2 border-red-400 text-red-100 text-sm font-bold flex items-center gap-2.5 shadow-lg"
        >
          <AlertTriangle className="w-5 h-5 text-red-300 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Macro Block Gate Banner (e.g. R4 Talent / R5 Couple Games / Finale locked until previous stage done) */}
      {!macroGate.allowed ? (
        <section className="rounded-2xl p-6 bg-amber-950/35 border-2 border-amber-400/60 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-7 h-7 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {roundMeta.name} Is Locked Until All Judges Submit
              </h2>
              <p className="text-sm text-amber-100/90 mt-1">
                No judge can score contestants here while{' '}
                <strong className="text-amber-300">{macroGate.blockingRoundName}</strong> still has
                pending unsubmitted couples.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {macroGate.pendingByJudge.map((pj) => (
              <div
                key={pj.judgeId}
                className="rounded-xl p-3.5 bg-[#040B27] border border-amber-400/35 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300">{pj.judgeName}</span>
                  <span className="text-slate-300 font-semibold">
                    {pj.submittedCount}/{pj.requiredCount} Submitted
                  </span>
                </div>
                <div className="text-xs text-slate-300">
                  Pending Serial Nos:{' '}
                  <span className="text-white font-semibold">
                    {pj.pendingCoupleNos.slice(0, 10).map((n) => `#${n}`).join(', ')}
                    {pj.pendingCoupleNos.length > 10 && ` (+${pj.pendingCoupleNos.length - 10} more)`}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {macroGate.blockingRoundId && (
            <button
              type="button"
              onClick={() => setSelectedRoundId(macroGate.blockingRoundId!)}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold"
            >
              Go Back to {macroGate.blockingRoundName}
            </button>
          )}
        </section>
      ) : (
        <>
          {/* Filter Toolbar (with 3 Age Groups: 1-8 Fluorescent, 9-17 Red, 18-23 Blue) */}
          <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to Sr.No..."
                  className="pl-9 pr-3 py-2 rounded-xl bg-[#040B27] border border-amber-400/30 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400 w-44"
                />
              </div>

              <div className="inline-flex flex-wrap rounded-xl bg-[#040B27] p-1 border border-slate-700/80 text-xs gap-0.5">
                <button
                  type="button"
                  onClick={() => setAgeGroupFilter(0)}
                  className={`px-2.5 py-1 rounded-lg font-semibold ${
                    ageGroupFilter === 0 ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  All 1–23
                </button>
                {AGE_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setAgeGroupFilter(g.id)}
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      ageGroupFilter === g.id
                        ? g.id === 1
                          ? 'bg-[#CCFF00] text-slate-950 font-extrabold'
                          : g.id === 2
                          ? 'bg-red-500 text-white font-extrabold'
                          : 'bg-blue-500 text-white font-extrabold'
                        : 'text-slate-300'
                    }`}
                  >
                    {g.shortLabel}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-xl bg-[#040B27] p-1 border border-slate-700/80 text-xs">
                {(
                  [
                    ['all', 'All'],
                    ['pending', 'Pending'],
                    ['submitted', 'Submitted'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setStatusFilter(k)}
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      statusFilter === k ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-xs text-slate-300 bg-[#061342] border border-amber-400/30 px-3 py-1.5 rounded-xl">
              <strong>{roundMeta.name}:</strong> {roundMeta.description}
            </div>
          </section>

          {/* Couples Cards */}
          <div
            className={`grid grid-cols-1 gap-4 ${
              roundMeta.criteria.length >= 2 ? 'xl:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {filteredCouples.map((couple) => {
              const entry = getEntry(state, judgeId, roundMeta.id, couple.srNo);
              const batch = getCoupleBatchStyle(couple.srNo);
              const cardValues = getCurrentCardValues(couple.srNo);
              const access = checkCoupleRoundAccess(state, judgeId, roundMeta.id, couple.srNo);

              const liveDraftTotal = roundMeta.criteria.reduce(
                (sum, c) => sum + (cardValues[c.key] ?? 0),
                0
              );
              const submittedTotal = getSubmittedRoundScore(
                state,
                judgeId,
                roundMeta.id,
                couple.srNo
              );

              const inputsDisabled =
                (entry.isSubmitted && !entry.isEditing) || (!entry.isSubmitted && !access.allowed);

              const hasPendingConsensus =
                roundMeta.id === 'matchFollowing' &&
                entry.pendingMatchScore !== null &&
                entry.pendingMatchScore !== undefined;

              return (
                <div
                  key={couple.srNo}
                  className={`gala-surface rounded-2xl p-4 space-y-3 border-2 ${batch.rowAccentClass} transition-colors ${
                    hasPendingConsensus
                      ? 'border-amber-400'
                      : entry.isEditing
                      ? 'border-sky-400'
                      : entry.isSubmitted
                      ? 'border-emerald-500/60'
                      : !access.allowed
                      ? 'border-slate-700/60 opacity-90'
                      : batch.cardBorderClass
                  }`}
                >
                  {/* Couple Card Header */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-sm font-extrabold border ${batch.pillClass}`}
                      >
                        <Hash className="w-3.5 h-3.5" />
                        {couple.srNo}
                      </span>
                      <div>
                        <div className="font-bold text-white text-sm sm:text-base">
                          {roundMeta.stage === 'finale'
                            ? getFinaleCoupleDisplayName(couple.srNo, couple.name)
                            : couple.name || `Couple Serial #${couple.srNo}`}
                        </div>
                        <div className="text-[11px] flex items-center gap-1.5">
                          {hasPendingConsensus ? (
                            <span className="text-amber-300 font-bold">
                              Entered ({entry.pendingMatchScore}) — Needs all 3 judges to match (Not scored yet)
                            </span>
                          ) : entry.isEditing ? (
                            <span className="text-sky-300 font-bold">Editing Submitted Score...</span>
                          ) : entry.isSubmitted ? (
                            <span className="text-emerald-300 font-bold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Submitted ({submittedTotal} pts)
                            </span>
                          ) : !access.allowed ? (
                            <span className="text-amber-300 font-semibold inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              {access.message}
                            </span>
                          ) : (
                            <span className="text-emerald-300 font-semibold">
                              {roundMeta.id === 'matchFollowing'
                                ? 'Ready — Enter score (all 3 judges must match)'
                                : 'Ready to Score & Submit'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-lg font-extrabold text-white tabular-nums">
                        {liveDraftTotal}
                      </div>
                      <div className="text-[10px] text-slate-400">/ {roundMeta.maxPerJudge} max</div>
                    </div>
                  </div>

                  {/* Criteria Inputs */}
                  <div
                    className={`grid gap-2.5 ${
                      roundMeta.criteria.length === 1
                        ? 'grid-cols-1'
                        : roundMeta.criteria.length === 2
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-3'
                    }`}
                  >
                    {roundMeta.criteria.map((crit) => (
                      <TenTableScoreBox
                        key={crit.key}
                        field={crit.key}
                        value={cardValues[crit.key] ?? 0}
                        disabled={inputsDisabled}
                        accentHex={judge.accentHex}
                        onChange={(v) => void handleFieldChange(couple.srNo, crit.key, v)}
                      />
                    ))}
                  </div>

                  {/* Submit / Gate Lock / Post-Submit Edit Controls */}
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    {!entry.isSubmitted ? (
                      <button
                        type="button"
                        onClick={() => void handleClickSubmit(couple.srNo)}
                        className={`w-full py-2.5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition ${
                          !access.allowed
                            ? 'bg-slate-800/90 border border-amber-400/35 text-amber-200 hover:border-amber-400'
                            : 'bg-gradient-to-r from-emerald-500 to-green-400 text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-105'
                        }`}
                      >
                        {!access.allowed ? <Lock className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                        {liveDraftTotal === 0
                          ? `Submit 0 Marks for #${couple.srNo}`
                          : `Submit ${liveDraftTotal} Marks for #${couple.srNo}`}
                      </button>
                    ) : entry.isEditing ? (
                      <div className="w-full flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleClickSubmit(couple.srNo)}
                          className="flex-1 py-2 rounded-xl bg-sky-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Save Edit ({liveDraftTotal})
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCancelEdit(couple.srNo)}
                          className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="text-xs text-emerald-300 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          Submitted &amp; Published
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleClickEdit(couple.srNo)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/60 text-amber-200 font-bold text-xs hover:bg-amber-400 hover:text-slate-950 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
