import React from 'react';
import {
  Crown,
  Eye,
  Lock,
  Radio,
  ShieldCheck,
  Unlock,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { ActivePanel } from '../types/event';
import { EVENT_LEADERSHIP, JUDGES } from '../data/eventConfig';

interface TopNavProps {
  activePanel: ActivePanel;
  onSelectPanel: (panel: ActivePanel) => void;
  sseConnected: boolean;
  lockedJudgeFocus: boolean;
  onToggleJudgeLock: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activePanel,
  onSelectPanel,
  sseConnected,
  lockedJudgeFocus,
  onToggleJudgeLock,
}) => {
  const isJudgePanel =
    activePanel === 'mansvi' || activePanel === 'kamlesh' || activePanel === 'manesh';

  const navItems: {
    id: ActivePanel;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      id: 'viewer',
      label: "Viewers' Panel",
      shortLabel: 'Viewers',
      icon: <Eye className="w-4 h-4" />,
      accentClass:
        activePanel === 'viewer'
          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-bold shadow-lg shadow-amber-500/25 border-amber-300'
          : 'bg-[#081A5C] text-white border-amber-400/35 hover:border-amber-400 hover:bg-[#0B237A]',
    },
    {
      id: 'mansvi',
      label: 'Mansvi Kucheria',
      shortLabel: 'Mansvi',
      icon: <UserCheck className="w-4 h-4" />,
      accentClass:
        activePanel === 'mansvi'
          ? 'bg-amber-400 text-slate-950 font-bold shadow-lg shadow-amber-400/25 border-amber-200'
          : 'bg-[#081A5C] text-amber-200 border-amber-400/35 hover:border-amber-400 hover:bg-[#0B237A]',
    },
    {
      id: 'kamlesh',
      label: 'Kamlesh Motiwale',
      shortLabel: 'Kamlesh',
      icon: <UserCheck className="w-4 h-4" />,
      accentClass:
        activePanel === 'kamlesh'
          ? 'bg-sky-400 text-slate-950 font-bold shadow-lg shadow-sky-400/25 border-sky-200'
          : 'bg-[#081A5C] text-sky-200 border-sky-400/35 hover:border-sky-400 hover:bg-[#0B237A]',
    },
    {
      id: 'manesh',
      label: 'Manesh Shah',
      shortLabel: 'Manesh',
      icon: <UserCheck className="w-4 h-4" />,
      accentClass:
        activePanel === 'manesh'
          ? 'bg-emerald-400 text-slate-950 font-bold shadow-lg shadow-emerald-400/25 border-emerald-200'
          : 'bg-[#081A5C] text-emerald-200 border-emerald-400/35 hover:border-emerald-400 hover:bg-[#0B237A]',
    },
    {
      id: 'admin',
      label: 'Exclusive Admin & Stage',
      shortLabel: 'Admin',
      icon: <ShieldCheck className="w-4 h-4" />,
      accentClass:
        activePanel === 'admin'
          ? 'bg-amber-300 text-slate-950 font-bold shadow-lg shadow-amber-400/25 border-amber-100'
          : 'bg-[#081A5C] text-amber-200 border-amber-400/40 hover:border-amber-400 hover:bg-[#0B237A]',
    },
  ];

  const visibleItems =
    lockedJudgeFocus && isJudgePanel
      ? navItems.filter((item) => item.id === activePanel || item.id === 'viewer')
      : navItems;

  const activeJudgeObj = JUDGES.find((j) => j.id === activePanel);

  return (
    <header className="sticky top-0 z-40 border-b border-amber-400/25 bg-[#040B27]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-5 py-2.5 flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between gap-2.5 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => onSelectPanel('viewer')}
            className="flex items-center gap-2.5 text-left group min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-white p-1 border-2 border-amber-400 shadow-md shadow-amber-500/20 shrink-0 group-hover:scale-105 transition-transform">
              <img src="/images/jsg-logo.png" alt="JSGIF Logo" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10px] font-bold tracking-[0.12em] text-amber-400 uppercase truncate">
                <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{EVENT_LEADERSHIP.presenter}</span>
              </div>
              <div className="font-display text-xs sm:text-sm font-bold tracking-wide text-white leading-snug">
                {EVENT_LEADERSHIP.title}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 md:hidden shrink-0">
            {isJudgePanel && (
              <button
                type="button"
                onClick={onToggleJudgeLock}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold border border-amber-400/40 bg-gala-850 text-amber-200 whitespace-nowrap"
              >
                {lockedJudgeFocus ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                {lockedJudgeFocus ? 'Locked' : 'Focus'}
              </button>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                sseConnected
                  ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-950/80 border-amber-500/40 text-amber-300'
              }`}
            >
              {sseConnected ? (
                <>
                  <Radio className="w-3 h-3 animate-pulse" /> LIVE
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" /> LOCAL
                </>
              )}
            </span>
          </div>
        </div>

        <nav
          className={
            lockedJudgeFocus && isJudgePanel
              ? 'flex items-center gap-2'
              : 'grid grid-cols-3 gap-2 md:flex md:flex-wrap md:items-center md:gap-1.5'
          }
        >
          {visibleItems.map((item) => {
            const spanClass =
              lockedJudgeFocus && isJudgePanel
                ? 'flex-1 justify-center'
                : item.id === 'viewer'
                ? 'col-span-2 md:col-span-1 justify-center'
                : 'col-span-1 justify-center';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPanel(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 md:px-2.5 md:py-1.5 rounded-xl md:rounded-lg text-xs font-bold border whitespace-nowrap transition-all ${spanClass} ${item.accentClass}`}
              >
                {item.icon}
                <span className="hidden 2xl:inline">{item.label}</span>
                <span className="2xl:hidden">{item.shortLabel}</span>
              </button>
            );
          })}

          {isJudgePanel && (
            <button
              type="button"
              onClick={onToggleJudgeLock}
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors ${
                lockedJudgeFocus
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-[#081A5C] border-amber-400/30 text-white hover:border-amber-400'
              }`}
              title={
                lockedJudgeFocus
                  ? `Showing only ${activeJudgeObj?.name}'s panel`
                  : 'Lock view to only this judge panel'
              }
            >
              {lockedJudgeFocus ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              {lockedJudgeFocus ? 'Unlock' : 'Focus'}
            </button>
          )}

          <div
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
              sseConnected
                ? 'bg-emerald-950/75 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-950/75 border-amber-500/40 text-amber-300'
            }`}
          >
            {sseConnected ? (
              <>
                <Radio className="w-3.5 h-3.5 animate-pulse" /> LIVE SYNC
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5" /> LOCAL
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};
