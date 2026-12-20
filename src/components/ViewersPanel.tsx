import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Hash,
  Mic,
  Search,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { EventState } from '../types/event';
import {
  AGE_GROUPS,
  EVENT_LEADERSHIP,
  getActiveOrderedRounds,
} from '../data/eventConfig';
import {
  getCoupleBatchStyle,
  getExclusiveFinaleCategoryRows,
  getFinaleCoupleDisplayName,
  getPrimaryTableRows,
} from '../lib/scoring';

const PRIMARY_QUALIFIED_FADE_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(90deg, rgba(204, 255, 0, 0.34) 0%, rgba(163, 230, 53, 0.16) 46%, rgba(37, 99, 235, 0.24) 82%, rgba(4, 13, 50, 0.92) 100%)',
};

const FINALE_WINNER_GOLD_FADE_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(90deg, rgba(250, 204, 21, 0.34) 0%, rgba(234, 179, 8, 0.16) 52%, rgba(4, 13, 50, 0.92) 100%)',
};

const FINALE_RUNNER_SILVER_FADE_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(90deg, rgba(226, 232, 240, 0.30) 0%, rgba(148, 163, 184, 0.15) 52%, rgba(4, 13, 50, 0.92) 100%)',
};

interface ViewersPanelProps {
  state: EventState;
}

export const ViewersPanel: React.FC<ViewersPanelProps> = ({ state }) => {
  const [sortByPoints, setSortByPoints] = useState(false);
  const [finaleSortByPoints, setFinaleSortByPoints] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [ageGroupFilter, setAgeGroupFilter] = useState<0 | 1 | 2 | 3>(0);

  const activeRounds = useMemo(
    () => getActiveOrderedRounds(state.surpriseElementEnabled, state.enabledRounds),
    [state.surpriseElementEnabled, state.enabledRounds]
  );
  const primaryRounds = useMemo(
    () => activeRounds.filter((r) => r.stage === 'primary'),
    [activeRounds]
  );
  const finaleRounds = useMemo(
    () => activeRounds.filter((r) => r.stage === 'finale'),
    [activeRounds]
  );

  const primaryRows = useMemo(() => getPrimaryTableRows(state), [state]);
  const finaleRows = useMemo(
    () => getExclusiveFinaleCategoryRows(state, finaleSortByPoints),
    [state, finaleSortByPoints]
  );

  const liveRounds = activeRounds.filter((r) => state.roundStatuses[r.id] === 'live');
  const upcomingRounds = activeRounds.filter((r) => state.roundStatuses[r.id] === 'upcoming');
  const hasAnyPrimaryScores = primaryRows.some((r) => r.hasAnyPrimarySubmitted);
  const primaryMaxTotal = useMemo(
    () => primaryRounds.reduce((sum, r) => sum + r.maxCombined, 0),
    [primaryRounds]
  );
  const finaleMaxTotal = useMemo(
    () => finaleRounds.reduce((sum, r) => sum + r.maxCombined, 0),
    [finaleRounds]
  );

  const filteredPrimaryRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = primaryRows.filter((row) => {
      if (ageGroupFilter !== 0 && row.ageGroupIndex !== ageGroupFilter) return false;
      if (!q) return true;
      const sr = String(row.srNo);
      const nameStr = (row.name || `couple #${sr}`).toLowerCase();
      return sr === q || sr.includes(q) || nameStr.includes(q);
    });

    if (sortByPoints) {
      return [...list].sort(
        (a, b) => b.primaryTotal - a.primaryTotal || a.srNo - b.srNo
      );
    }
    return [...list].sort((a, b) => a.srNo - b.srNo);
  }, [primaryRows, searchQuery, ageGroupFilter, sortByPoints]);

  const isExclusiveFinaleMode = state.audienceTableMode === 'finale';

  return (
    <div className="w-full px-4 sm:px-6 py-5 sm:py-6 space-y-5 sm:space-y-6">
      {/* Strictly View-Only Audience Header */}
      <section className="gala-surface rounded-2xl p-4 sm:p-5 space-y-4 md:space-y-0">
        {/* Mobile Trophy Showcase (Visible on phones so both trophies appear clearly!) */}
        <div className="flex sm:hidden items-center justify-center gap-4 pt-1">
          <div className="flex flex-col items-center gap-1">
            <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-amber-400/75 shadow-lg shadow-amber-500/25 bg-[#040B27] p-1">
              <img
                src="/images/winner-trophy.png"
                alt="Winner Trophy"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              Winner Trophy
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-slate-300/60 shadow-lg shadow-slate-400/20 bg-[#040B27] p-1">
              <img
                src="/images/runner-trophy.png"
                alt="Runner-Up Trophy"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-200">
              Runner-Up Trophy
            </span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center gap-4 sm:gap-5">
          <div className="hidden sm:flex flex-col items-center gap-1 shrink-0">
            <div className="w-24 h-24 md:w-28 md:h-28 rounded-xl overflow-hidden border-2 border-amber-400/65 shadow-lg shadow-amber-500/20 bg-[#040B27] p-1">
              <img
                src="/images/winner-trophy.png"
                alt="Winner Trophy"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
              Winner
            </span>
          </div>

          <div className="flex-1 text-center md:text-left space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[10px] sm:text-[11px] font-bold tracking-wider uppercase">
              <Crown className="w-3.5 h-3.5 shrink-0" />
              Official Audience Scoreboard • View Only
            </div>
            <h1 className="font-display text-xl sm:text-3xl font-extrabold tracking-wide leading-tight gold-shimmer-text">
              {EVENT_LEADERSHIP.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
              Live progress across <strong className="text-white">23 Couples</strong> in 3 age categories.
              Each couple enters for <strong className="text-amber-300">R1 Ramp Walk → R2 Intro → R3 GK Quiz</strong>,
              followed by <strong className="text-white">R4 Hunar / Talent</strong>, age-group <strong className="text-white">R5 Couple Games</strong>,
              and the <strong className="text-emerald-300">Exclusive Top 10 Grand Finale (3 + 4 + 3 Toppers)</strong>.
            </p>

            <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-1">
              {EVENT_LEADERSHIP.anchors.map((a) => (
                <span
                  key={a.role}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gala-900/90 border border-amber-400/30 text-[11px] text-slate-200"
                >
                  <Mic className="w-3 h-3 text-amber-400 shrink-0" />
                  <span className="text-slate-400">{a.role}:</span>
                  <span className="font-semibold text-amber-200">{a.name}</span>
                </span>
              ))}
            </div>

            {/* Official Leadership Portrait Cards (Sujas Shah, Kamleshji Motiwale, Kalpak Shah) */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2 max-w-2xl mx-auto md:mx-0">
              {[
                {
                  photo: '/images/sujas-shah.jpg',
                  role: 'Pune Zone Coordinator',
                  name: 'Sujas Shah',
                },
                {
                  photo: '/images/kamlesh-motiwale.jpg',
                  role: 'Mr & Mrs Committee Coordinator',
                  name: 'Kamleshji Motiwale',
                },
                {
                  photo: '/images/kalpak-shah.jpg',
                  role: 'Pune Zone Secretary',
                  name: 'Kalpak Shah',
                },
              ].map((leader) => (
                <div
                  key={leader.name}
                  className="rounded-xl p-2 bg-[#040D32]/90 border border-amber-400/45 flex flex-col items-center text-center gap-1.5 shadow-lg"
                >
                  <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-lg overflow-hidden border border-amber-300/65 bg-[#02071A] shrink-0">
                    <img
                      src={leader.photo}
                      alt={`${leader.name} — ${leader.role}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-amber-300">
                      {leader.role}
                    </div>
                    <div className="text-[11px] sm:text-xs font-extrabold text-white mt-0.5">
                      {leader.name}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hidden sm:flex flex-col items-center gap-1 shrink-0">
            <div className="w-24 h-24 md:w-28 md:h-28 rounded-xl overflow-hidden border-2 border-slate-300/50 shadow-lg bg-[#040B27] p-1">
              <img
                src="/images/runner-trophy.png"
                alt="Runner Trophy"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-200">
              Runner-Up
            </span>
          </div>
        </div>
      </section>

      {/* Age-Group Scale Info Box (Explicitly Requested on Audience Panel) */}
      <section className="gala-surface rounded-2xl p-3.5 sm:p-4 border border-amber-400/35 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Age Category Color Scale &amp; Grand Finale Toppers Guide
          </h2>
          <span className="text-[11px] text-slate-300">
            Each category crowns <strong>1 Winner + 1 Runner-Up</strong> in the Grand Finale
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Below 45: Fluorescent */}
          <div className="rounded-xl p-3.5 bg-[#CCFF00]/10 border border-[#CCFF00]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full bg-[#CCFF00] shadow-[0_0_10px_#CCFF00] shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-extrabold text-[#D9FF33]">Below 45 Years • Fluorescent</div>
                <div className="text-[11px] text-slate-200">Serial Nos. #1 to #8</div>
              </div>
            </div>
            <div className="self-start sm:self-center ml-7 sm:ml-0 px-2.5 py-1 rounded-lg bg-[#CCFF00]/15 border border-[#CCFF00]/40 text-[11px] whitespace-nowrap">
              <strong className="text-[#D9FF33]">3 Toppers</strong>
              <span className="text-slate-200"> • 1W + 1R</span>
            </div>
          </div>

          {/* 46 to 54: Red */}
          <div className="rounded-xl p-3.5 bg-red-600/15 border border-red-500/75 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full bg-red-500 shadow-[0_0_10px_#EF4444] shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-extrabold text-red-300">46 to 54 Years • Red</div>
                <div className="text-[11px] text-slate-200">Serial Nos. #9 to #17</div>
              </div>
            </div>
            <div className="self-start sm:self-center ml-7 sm:ml-0 px-2.5 py-1 rounded-lg bg-red-500/20 border border-red-400/40 text-[11px] whitespace-nowrap">
              <strong className="text-red-200">4 Toppers</strong>
              <span className="text-slate-200"> • 1W + 1R</span>
            </div>
          </div>

          {/* 55 & Above: Blue */}
          <div className="rounded-xl p-3.5 bg-blue-600/15 border border-blue-400/75 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="w-4 h-4 rounded-full bg-blue-500 shadow-[0_0_10px_#3B82F6] shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-extrabold text-blue-300">55 Years &amp; Above • Blue</div>
                <div className="text-[11px] text-slate-200">Serial Nos. #18 to #23</div>
              </div>
            </div>
            <div className="self-start sm:self-center ml-7 sm:ml-0 px-2.5 py-1 rounded-lg bg-blue-500/20 border border-blue-400/40 text-[11px] whitespace-nowrap">
              <strong className="text-blue-200">3 Toppers</strong>
              <span className="text-slate-200"> • 1W + 1R</span>
            </div>
          </div>
        </div>
      </section>

      {/* Live & Upcoming Event Rounds */}
      <section className="gala-surface rounded-2xl p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              Live &amp; Upcoming Rounds Schedule
            </h2>
            <p className="text-xs text-slate-300">
              {liveRounds.length > 0 ? (
                <>
                  Live Now:{' '}
                  <strong className="text-amber-300">
                    {liveRounds.map((r) => r.shortName).join(' • ')}
                  </strong>
                  {upcomingRounds.length > 0 && (
                    <>
                      {' '}
                      • Upcoming:{' '}
                      <span className="text-sky-300 font-semibold">
                        {upcomingRounds.map((u) => u.shortName).join(' → ')}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <>Schedule statuses controlled by Organizer.</>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-300">
              Primary Max: {primaryMaxTotal.toLocaleString()} pts
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
              Grand Finale Max: {finaleMaxTotal.toLocaleString()} pts
            </span>
          </div>
        </div>

        {/* Stage 1: Primary */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
            Stage 1 — Primary Selection (23 Couples)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {primaryRounds.map((round) => {
              const st = state.roundStatuses[round.id];
              return (
                <div
                  key={round.id}
                  className={`rounded-xl p-2.5 border flex flex-col justify-between gap-1 ${
                    st === 'live'
                      ? 'bg-gradient-to-br from-amber-500/20 via-gala-800 to-gala-900 border-amber-400 shadow'
                      : st === 'completed'
                      ? 'bg-emerald-950/35 border-emerald-500/35'
                      : 'bg-gala-900/80 border-slate-600/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-slate-300">
                      {round.numberLabel}
                    </span>
                    {st === 'live' ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-extrabold uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                        Live Now
                      </span>
                    ) : st === 'completed' ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-bold uppercase">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Done
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-300 text-[9px] font-bold uppercase">
                        <Clock className="w-2.5 h-2.5" /> Upcoming
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-xs sm:text-sm text-white flex items-center justify-between gap-1">
                    <span>{round.shortName}</span>
                    <span className="text-[10px] font-extrabold text-amber-300 tabular-nums shrink-0">
                      Max {round.maxCombined.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300 leading-snug">{round.description}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stage 2: Grand Finale (Chronological: GF1 -> GF2 -> Rapid Fire -> Surprise LAST) */}
        <div className="space-y-1.5 pt-2 border-t border-white/10">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
            Stage 2 — Exclusive Grand Finale (Top 10: 3 Fluorescent + 4 Red + 3 Blue)
          </div>
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-2 ${
              finaleRounds.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
            }`}
          >
            {finaleRounds.map((round) => {
              const st = state.roundStatuses[round.id];
              const isFinal = round.id === 'rapidFire';
              return (
                <div
                  key={round.id}
                  className={`rounded-xl p-2.5 border flex flex-col justify-between gap-1 ${
                    st === 'live'
                      ? 'bg-gradient-to-br from-orange-500/20 via-gala-800 to-gala-900 border-amber-400 shadow'
                      : st === 'completed'
                      ? 'bg-emerald-950/35 border-emerald-500/35'
                      : isFinal
                      ? 'bg-[#081A5C] border-amber-400/45'
                      : 'bg-gala-900/80 border-slate-600/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-extrabold uppercase ${
                        isFinal ? 'text-amber-300' : 'text-slate-300'
                      }`}
                    >
                      {round.numberLabel}
                    </span>
                    {st === 'live' ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-extrabold uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                        Live Now
                      </span>
                    ) : st === 'completed' ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-bold uppercase">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Done
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-300 text-[9px] font-bold uppercase">
                        <Clock className="w-2.5 h-2.5" /> Upcoming
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-xs sm:text-sm text-white flex items-center justify-between gap-1">
                    <span>{round.shortName}</span>
                    <span className="text-[10px] font-extrabold text-amber-300 tabular-nums shrink-0">
                      Max {round.maxCombined.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300 leading-snug">{round.description}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* COMPLETELY SEPARATE TABLES: Primary Selection vs. Exclusive Grand Finale Top 10 */}
      {!isExclusiveFinaleMode ? (
        <section className="gala-surface rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-400" />
                Primary Selection Table (#1–#23)
              </h2>
              <p className="text-xs text-slate-300">
                Displays Primary Rounds (R1–R5) only. Qualifying Toppers (3 + 4 + 3 = 10) advance to the separate Exclusive Grand Finale table.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Sr.No..."
                  className="pl-9 pr-3 py-1.5 rounded-lg bg-gala-950 border border-amber-400/30 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400 w-36"
                />
              </div>

              <div className="inline-flex flex-wrap rounded-lg bg-gala-950 p-0.5 border border-slate-700/80 text-xs">
                <button
                  type="button"
                  onClick={() => setAgeGroupFilter(0)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition ${
                    ageGroupFilter === 0 ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  All (1–23)
                </button>
                {AGE_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setAgeGroupFilter(g.id)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition ${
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

              <button
                type="button"
                onClick={() => setSortByPoints((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  sortByPoints
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-gala-950 border-slate-600/60 text-slate-200'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                {sortByPoints ? 'Sorted by Points' : 'Order: Serial No.'}
              </button>
            </div>
          </div>

          {/* Primary Table (Desktop) — ZERO Finale Points & ZERO Judge Marks */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-amber-400/20">
            <table className="w-full text-left border-separate border-spacing-0">
              <thead>
                <tr className="bg-[#051142] text-[11px] uppercase tracking-wider text-amber-300">
                  <th className="py-3 px-3.5 border-b border-amber-400/25">Sr.No.</th>
                  <th className="py-3 px-3.5 border-b border-amber-400/25">Participant / Couple</th>
                  {primaryRounds.map((r) => (
                    <th key={r.id} className="py-3 px-2.5 text-center border-b border-amber-400/25">
                      <div>{r.shortName}</div>
                      <div className="text-[9px] font-semibold text-slate-400">
                        Max {r.maxCombined}
                      </div>
                    </th>
                  ))}
                  <th className="py-3 px-4 text-right bg-black/55 text-white border-b border-amber-400/25">
                    <div>Primary Points</div>
                    <div className="text-[9px] font-semibold text-amber-300">
                      Max {primaryMaxTotal.toLocaleString()}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredPrimaryRows.map((row) => {
                  const batch = getCoupleBatchStyle(row.srNo);
                  const fmtRound = (val: number | null) => (val === null ? '—' : val);
                  const isQualified =
                    hasAnyPrimaryScores &&
                    row.isTop10Finalist &&
                    (state.top10Locked || row.hasAnyPrimarySubmitted);
                  const tdSep = isQualified
                    ? 'border-t border-b border-[#CCFF00]/45'
                    : 'border-b border-white/10';
                  const firstLeftBorder = isQualified
                    ? 'border-l-4 border-l-[#CCFF00]'
                    : batch.rowAccentClass;

                  return (
                    <tr
                      key={row.srNo}
                      style={isQualified ? PRIMARY_QUALIFIED_FADE_STYLE : undefined}
                      className={
                        isQualified
                          ? 'transition-colors'
                          : 'hover:bg-white/[0.04] bg-[#040D32]/85'
                      }
                    >
                      <td className={`py-2.5 px-3.5 ${tdSep} ${firstLeftBorder}`}>
                        <span
                          className={`inline-flex items-center justify-center min-w-[2.5rem] px-2.5 py-1 rounded-lg text-xs font-extrabold border ${batch.pillClass}`}
                        >
                          #{row.srNo}
                        </span>
                      </td>
                      <td className={`py-2.5 px-3.5 ${tdSep}`}>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-white">
                            {row.name || `Couple Serial #${row.srNo}`}
                          </span>
                          {isQualified && (
                            <span className="px-2 py-0.5 rounded bg-[#CCFF00]/25 border border-[#CCFF00]/80 text-[#E6FF66] text-[10px] font-extrabold tracking-wide shadow-[0_0_10px_rgba(204,255,0,0.25)]">
                              QUALIFIED TOP 10
                            </span>
                          )}
                        </div>
                        {!state.hideRanksOnViewer && row.primaryRank > 0 && (
                          <div className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
                            <Award className="w-3 h-3" /> Primary Rank #{row.primaryRank}
                          </div>
                        )}
                      </td>
                      {primaryRounds.map((r) => (
                        <td
                          key={r.id}
                          className={`py-2.5 px-2.5 text-center tabular-nums text-slate-200 ${tdSep}`}
                        >
                          {fmtRound(
                            row.primaryRoundTotals[
                              r.id as keyof typeof row.primaryRoundTotals
                            ] ?? null
                          )}
                        </td>
                      ))}
                      <td
                        className={`py-2.5 px-4 text-right ${tdSep} ${
                          isQualified ? 'bg-blue-950/15' : 'bg-black/45'
                        }`}
                      >
                        {row.hasAnyPrimarySubmitted ? (
                          <span
                            className={`text-lg font-extrabold tabular-nums ${
                              isQualified ? 'text-[#E6FF66]' : 'text-amber-300'
                            }`}
                          >
                            {row.primaryTotal}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Primary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 md:hidden">
            {filteredPrimaryRows.map((row) => {
              const batch = getCoupleBatchStyle(row.srNo);
              const isQualified =
                hasAnyPrimaryScores &&
                row.isTop10Finalist &&
                (state.top10Locked || row.hasAnyPrimarySubmitted);
              return (
                <div
                  key={row.srNo}
                  style={isQualified ? PRIMARY_QUALIFIED_FADE_STYLE : undefined}
                  className={`rounded-2xl p-4 border space-y-3 shadow-md ${
                    isQualified
                      ? 'border-[#CCFF00]/80 border-l-4 border-l-[#CCFF00] shadow-[0_0_16px_rgba(204,255,0,0.18)]'
                      : `bg-[#05103B] ${batch.cardBorderClass} ${batch.rowAccentClass}`
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center gap-0.5 min-w-[3rem] px-2.5 py-1.5 rounded-xl text-sm font-extrabold border shrink-0 ${batch.pillClass}`}
                      >
                        <Hash className="w-3.5 h-3.5" />
                        {row.srNo}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-white text-sm leading-snug truncate">
                          {row.name || `Couple Serial #${row.srNo}`}
                        </div>
                        <div className="text-[11px] text-slate-300">{batch.batchLabel}</div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {!state.hideRanksOnViewer && row.primaryRank > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                              <Award className="w-3 h-3" /> Rank #{row.primaryRank}
                            </span>
                          )}
                          {isQualified && (
                            <span className="px-1.5 py-0.5 rounded bg-[#CCFF00]/25 border border-[#CCFF00]/80 text-[#E6FF66] text-[9px] font-extrabold">
                              QUALIFIED TOP 10
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 bg-black/35 px-2.5 py-1.5 rounded-xl border border-amber-400/20">
                      <div className="text-[9px] uppercase font-bold text-slate-400">Primary</div>
                      {row.hasAnyPrimarySubmitted ? (
                        <div
                          className={`text-lg font-extrabold tabular-nums leading-tight ${
                            isQualified ? 'text-[#E6FF66]' : 'text-amber-300'
                          }`}
                        >
                          {row.primaryTotal}
                        </div>
                      ) : (
                        <div className="text-sm font-bold text-slate-400 leading-tight">—</div>
                      )}
                    </div>
                  </div>

                  {/* Round-by-round mini chips for clear recognition on mobile */}
                  <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/10">
                    {primaryRounds.map((r) => {
                      const val =
                        row.primaryRoundTotals[r.id as keyof typeof row.primaryRoundTotals] ?? null;
                      return (
                        <div
                          key={r.id}
                          className="rounded-lg bg-[#030A26] border border-white/10 px-2 py-1.5 text-center"
                        >
                          <div className="text-[9px] font-bold text-slate-400 truncate">
                            {r.shortName}
                          </div>
                          <div className="text-xs font-extrabold text-slate-100 tabular-nums">
                            {val === null ? '—' : val}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* EXCLUSIVE GRAND FINALE TABLE — ONLY THE 10 QUALIFYING TOPPERS (3 + 4 + 3), ZERO OTHER MEMBERS & ZERO PRIMARY POINTS */
        <section className="gala-surface rounded-2xl p-4 sm:p-5 space-y-5 border-2 border-amber-400/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                Exclusive Grand Finale Scoreboard
              </div>
              <h2 className="text-xl font-extrabold text-white mt-0.5">
                Top 10 Finalists Only (3 Category Winners &amp; 3 Runners-Up)
              </h2>
              <p className="text-xs text-slate-300">
                Clean Finale slate — shows only the selected Top 10 qualifiers with their couple names in serial order. Gold = Winner, Silver = Runner-Up.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFinaleSortByPoints((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition self-start sm:self-center shrink-0 ${
                finaleSortByPoints
                  ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                  : 'bg-gala-950 border-slate-600/60 text-slate-200'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {finaleSortByPoints ? 'Sorted by Finale Score' : 'Order: Serial No.'}
            </button>
          </div>

          <div className="space-y-5">
            {AGE_GROUPS.map((grp) => {
              const catRows = finaleRows.filter((r) => r.ageGroupIndex === grp.id);
              const hdrClass =
                grp.id === 1
                  ? 'text-[#D9FF33] border-[#CCFF00]/50 bg-[#CCFF00]/10'
                  : grp.id === 2
                  ? 'text-red-300 border-red-500/50 bg-red-500/10'
                  : 'text-blue-300 border-blue-400/50 bg-blue-500/10';

              return (
                <div key={grp.id} className="rounded-xl border border-white/15 overflow-hidden">
                  <div className={`px-4 py-2.5 border-b font-extrabold text-xs sm:text-sm flex items-center justify-between ${hdrClass}`}>
                    <span>
                      {grp.label} — Top {grp.topperQuota} Finalists
                    </span>
                    <span className="text-[11px] font-semibold">
                      1 Winner + 1 Runner-Up
                    </span>
                  </div>

                  <div className="md:hidden text-[10px] text-amber-300/80 font-semibold text-center py-1 bg-[#030A26] border-b border-white/10">
                    ← Swipe left/right to see all finale rounds →
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left border-separate border-spacing-0">
                      <thead>
                        <tr className="bg-[#051142] text-[11px] uppercase tracking-wider text-amber-300">
                          <th className="py-2.5 px-3 border-b border-white/10">Sr.No.</th>
                          <th className="py-2.5 px-3 border-b border-white/10">Finalist Couple</th>
                          {finaleRounds.map((r) => (
                            <th key={r.id} className="py-2.5 px-2.5 text-center border-b border-white/10">
                              <div>{r.shortName}</div>
                              <div className="text-[9px] font-semibold text-slate-400">
                                Max {r.maxCombined.toLocaleString()}
                              </div>
                            </th>
                          ))}
                          <th className="py-2.5 px-4 text-right bg-black/55 text-white border-b border-white/10">
                            <div>Finale Score</div>
                            <div className="text-[9px] font-semibold text-emerald-300">
                              Max {finaleMaxTotal.toLocaleString()}
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {catRows.map((row) => {
                          const batch = getCoupleBatchStyle(row.srNo);
                          const fmtF = (v: number | null) => (v === null ? '—' : v);
                          const isWinner = row.awardLabel === 'WINNER';
                          const isRunner = row.awardLabel === 'RUNNER-UP';
                          const rowStyle = isWinner
                            ? FINALE_WINNER_GOLD_FADE_STYLE
                            : isRunner
                            ? FINALE_RUNNER_SILVER_FADE_STYLE
                            : undefined;
                          const tdSep = isWinner
                            ? 'border-t border-b border-amber-400/50'
                            : isRunner
                            ? 'border-t border-b border-slate-300/45'
                            : 'border-b border-white/10';
                          const firstLeft = isWinner
                            ? 'border-l-4 border-l-amber-400'
                            : isRunner
                            ? 'border-l-4 border-l-slate-300'
                            : batch.rowAccentClass;
                          return (
                            <tr
                              key={row.srNo}
                              style={rowStyle}
                              className={
                                isWinner || isRunner
                                  ? 'transition-colors'
                                  : 'bg-[#040D32]/90 hover:bg-white/[0.03]'
                              }
                            >
                              <td className={`py-2.5 px-3 ${tdSep} ${firstLeft}`}>
                                <span
                                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${batch.pillClass}`}
                                >
                                  #{row.srNo}
                                </span>
                              </td>
                              <td className={`py-2.5 px-3 ${tdSep}`}>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-white">
                                    {getFinaleCoupleDisplayName(row.srNo, row.name)}
                                  </span>
                                  {isWinner && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold shadow">
                                      <Trophy className="w-3 h-3" /> WINNER
                                    </span>
                                  )}
                                  {isRunner && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 text-slate-950 text-[10px] font-extrabold shadow">
                                      <Award className="w-3 h-3" /> RUNNER-UP
                                    </span>
                                  )}
                                </div>
                              </td>
                              {finaleRounds.map((r) => (
                                <td
                                  key={r.id}
                                  className={`py-2.5 px-2.5 text-center tabular-nums text-slate-200 ${tdSep}`}
                                >
                                  {fmtF(
                                    row.finaleRoundTotals[
                                      r.id as keyof typeof row.finaleRoundTotals
                                    ] ?? null
                                  )}
                                </td>
                              ))}
                              <td
                                className={`py-2.5 px-4 text-right ${tdSep} ${
                                  isWinner || isRunner ? 'bg-black/20' : 'bg-black/45'
                                }`}
                              >
                                {row.hasAnyFinaleSubmitted ? (
                                  <span
                                    className={`text-lg font-extrabold tabular-nums ${
                                      isWinner
                                        ? 'text-amber-300'
                                        : isRunner
                                        ? 'text-slate-100'
                                        : 'text-amber-300'
                                    }`}
                                  >
                                    {row.finaleTotal}
                                  </span>
                                ) : (
                                  <span className="text-xs font-bold text-slate-400">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
