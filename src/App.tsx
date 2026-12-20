import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivePanel, EventState, JudgeId, QuizTurnRecord, RoundId, ScoreField } from './types/event';
import { EVENT_LEADERSHIP, JUDGES } from './data/eventConfig';
import {
  AuthRole,
  apiAdminAction,
  apiCheckToken,
  apiConsumeGkPair,
  apiConsumeQuizQuestion,
  apiFetchState,
  apiPostJudgeDraft,
  apiPostJudgeEditMode,
  apiPostJudgeSubmit,
  apiPostStageScore,
  clearAuthToken,
  getSavedAuthToken,
  loadLocalCache,
  onAuthExpired,
  saveLocalCache,
} from './lib/syncClient';
import { GalaBackdrop } from './components/GalaBackdrop';
import { TopNav } from './components/TopNav';
import { ViewersPanel } from './components/ViewersPanel';
import { JudgePanel } from './components/JudgePanel';
import { AdminPanel } from './components/AdminPanel';
import { AuthLockGate } from './components/AuthLockGate';
import { DeveloperCreditModal } from './components/DeveloperCreditModal';

function parseInitialRoute(): { panel: ActivePanel; judgeLocked: boolean } {
  try {
    const params = new URLSearchParams(window.location.search);
    const judgeParam = params.get('judge');
    if (judgeParam === 'mansvi' || judgeParam === 'kamlesh' || judgeParam === 'manesh') {
      return { panel: judgeParam, judgeLocked: true };
    }
    const panelParam = params.get('panel');
    if (
      panelParam === 'viewer' ||
      panelParam === 'mansvi' ||
      panelParam === 'kamlesh' ||
      panelParam === 'manesh' ||
      panelParam === 'admin'
    ) {
      return { panel: panelParam, judgeLocked: false };
    }
    const hash = window.location.hash.replace(/^#\/?/, '');
    if (hash === 'judge/mansvi' || hash === 'mansvi') return { panel: 'mansvi', judgeLocked: true };
    if (hash === 'judge/kamlesh' || hash === 'kamlesh') return { panel: 'kamlesh', judgeLocked: true };
    if (hash === 'judge/manesh' || hash === 'manesh') return { panel: 'manesh', judgeLocked: true };
    // Redirect any direct stage/quiz links strictly inside Exclusive Admin Panel
    if (hash === 'admin' || hash === 'matrix' || hash === 'stage' || hash === 'quiz') {
      return { panel: 'admin', judgeLocked: false };
    }
  } catch {
    // ignore
  }
  return { panel: 'viewer', judgeLocked: false };
}

export const App: React.FC = () => {
  const initialRoute = parseInitialRoute();
  const [activePanel, setActivePanel] = useState<ActivePanel>(initialRoute.panel);
  const [lockedJudgeFocus, setLockedJudgeFocus] = useState<boolean>(initialRoute.judgeLocked);
  const [showCreditPopup, setShowCreditPopup] = useState<boolean>(true);
  const [state, setState] = useState<EventState>(() => loadLocalCache());
  const [sseConnected, setSseConnected] = useState<boolean>(false);

  const [unlockedRoles, setUnlockedRoles] = useState<Record<AuthRole, boolean>>({
    mansvi: false,
    kamlesh: false,
    manesh: false,
    admin: false,
  });

  const activePanelRef = useRef(activePanel);
  activePanelRef.current = activePanel;
  const unlockedRolesRef = useRef(unlockedRoles);
  unlockedRolesRef.current = unlockedRoles;

  const getPreferredAuthToken = useCallback((panel: ActivePanel): string | null => {
    if (panel === 'admin') return getSavedAuthToken('admin');
    if (panel === 'mansvi' || panel === 'kamlesh' || panel === 'manesh') {
      return getSavedAuthToken(panel) || getSavedAuthToken('admin');
    }
    return getSavedAuthToken('admin');
  }, []);

  const syncFromState = useCallback((next: EventState) => {
    saveLocalCache(next);
    setState(next);
  }, []);

  useEffect(() => {
    const roles: AuthRole[] = ['mansvi', 'kamlesh', 'manesh', 'admin'];
    roles.forEach((role) => {
      void apiCheckToken(role).then((valid) => {
        if (valid) {
          setUnlockedRoles((prev) => ({ ...prev, [role]: true }));
        } else {
          clearAuthToken(role);
        }
      });
    });

    const unsub = onAuthExpired((expiredRole) => {
      setUnlockedRoles((prev) => ({ ...prev, [expiredRole]: false }));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let alive = true;

    const refreshWithAuth = () => {
      const panel = activePanelRef.current;
      if (panel === 'viewer') {
        void apiFetchState(null).then((remote) => {
          if (alive && remote) syncFromState(remote);
        });
        return;
      }
      const tok = getPreferredAuthToken(panel);
      void apiFetchState(tok).then((remote) => {
        if (!alive || !remote) return;
        if (panel === 'admin' && unlockedRolesRef.current.admin && (!remote.judgeRounds || !remote.editHistory)) {
          clearAuthToken('admin');
          setUnlockedRoles((prev) => ({ ...prev, admin: false }));
          return;
        }
        if (
          (panel === 'mansvi' || panel === 'kamlesh' || panel === 'manesh') &&
          unlockedRolesRef.current[panel] &&
          !unlockedRolesRef.current.admin &&
          !remote.judgeRounds
        ) {
          clearAuthToken(panel);
          setUnlockedRoles((prev) => ({ ...prev, [panel]: false }));
          return;
        }
        syncFromState(remote);
      });
    };

    refreshWithAuth();

    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events');
      es.onopen = () => {
        if (alive) {
          setSseConnected(true);
          refreshWithAuth();
        }
      };
      es.addEventListener('state', (ev: MessageEvent) => {
        if (!alive) return;
        try {
          const remote = JSON.parse(ev.data) as EventState;
          setSseConnected(true);
          const panel = activePanelRef.current;
          if (panel === 'viewer') {
            syncFromState(remote);
            return;
          }
          const tok = getPreferredAuthToken(panel);
          if (tok) {
            void apiFetchState(tok).then((authedState) => {
              if (!alive || !authedState) return;
              if (panel === 'admin' && unlockedRolesRef.current.admin && (!authedState.judgeRounds || !authedState.editHistory)) {
                clearAuthToken('admin');
                setUnlockedRoles((prev) => ({ ...prev, admin: false }));
                return;
              }
              if (
                (panel === 'mansvi' || panel === 'kamlesh' || panel === 'manesh') &&
                unlockedRolesRef.current[panel] &&
                !unlockedRolesRef.current.admin &&
                !authedState.judgeRounds
              ) {
                clearAuthToken(panel);
                setUnlockedRoles((prev) => ({ ...prev, [panel]: false }));
                return;
              }
              syncFromState(authedState);
            });
          } else {
            syncFromState(remote);
          }
        } catch {
          // ignore
        }
      });
      es.onerror = () => {
        if (alive) setSseConnected(false);
      };
    } catch {
      setSseConnected(false);
    }

    const fallbackPollId = window.setInterval(() => {
      if (alive) refreshWithAuth();
    }, 10000);

    const onHashChange = () => {
      const next = parseInitialRoute();
      setActivePanel(next.panel);
      setLockedJudgeFocus(next.judgeLocked);
    };
    window.addEventListener('hashchange', onHashChange);

    return () => {
      alive = false;
      window.clearInterval(fallbackPollId);
      window.removeEventListener('hashchange', onHashChange);
      if (es) es.close();
    };
  }, [getPreferredAuthToken, syncFromState]);

  useEffect(() => {
    const tok = getPreferredAuthToken(activePanel);
    void apiFetchState(tok).then((remote) => {
      if (remote) syncFromState(remote);
    });
  }, [activePanel, unlockedRoles, getPreferredAuthToken, syncFromState]);

  const handleSelectPanel = (panel: ActivePanel) => {
    setActivePanel(panel);
    if (panel !== 'mansvi' && panel !== 'kamlesh' && panel !== 'manesh') {
      setLockedJudgeFocus(false);
    }
    try {
      const targetHash =
        panel === 'mansvi' || panel === 'kamlesh' || panel === 'manesh'
          ? `#judge/${panel}`
          : `#${panel}`;
      window.history.replaceState({}, '', targetHash);
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUnlocked = async (role: AuthRole, token: string) => {
    setUnlockedRoles((prev) => ({ ...prev, [role]: true }));
    const remote = await apiFetchState(token);
    if (remote) syncFromState(remote);
  };

  const handleLockRole = (role: AuthRole) => {
    clearAuthToken(role);
    setUnlockedRoles((prev) => ({ ...prev, [role]: false }));
  };

  const judgePanelMeta =
    activePanel === 'mansvi' || activePanel === 'kamlesh' || activePanel === 'manesh'
      ? JUDGES.find((j) => j.id === activePanel)
      : null;

  return (
    <div className="min-h-screen bg-[#01040F] flex justify-center">
      {/* 10:8 LED Aspect Stage Frame on tablets/desktop/LED walls; full width on phones */}
      <div className="w-full md:max-w-[min(100vw,125vh)] min-h-screen flex flex-col bg-[#03081C] text-slate-100 relative overflow-x-hidden md:border-x-2 md:border-amber-400/25 shadow-[0_0_80px_rgba(0,0,0,0.9)]">
        <GalaBackdrop />

        <TopNav
          activePanel={activePanel}
          onSelectPanel={handleSelectPanel}
          sseConnected={sseConnected}
          lockedJudgeFocus={lockedJudgeFocus}
          onToggleJudgeLock={() => setLockedJudgeFocus((v) => !v)}
        />

        <main className="flex-1 relative z-10">
          {activePanel === 'viewer' && <ViewersPanel state={state} />}

          {judgePanelMeta &&
            (unlockedRoles[judgePanelMeta.id] || unlockedRoles.admin ? (
              <JudgePanel
                key={judgePanelMeta.id}
                judgeId={judgePanelMeta.id}
                state={state}
                onDraftChange={async (judgeId: JudgeId, roundId: RoundId, coupleNo: number, field: ScoreField, value: number) => {
                  const res = await apiPostJudgeDraft(judgeId, roundId, coupleNo, field, value);
                  if (res.state) syncFromState(res.state);
                }}
                onSubmitCouple={async (judgeId, roundId, coupleNo, values) => {
                  const res = await apiPostJudgeSubmit(judgeId, roundId, coupleNo, values);
                  if (res.state) syncFromState(res.state);
                  return {
                    ok: res.ok,
                    error: res.error,
                    consensusPending: res.consensusPending,
                    consensusSynced: res.consensusSynced,
                    matchMismatch: res.matchMismatch,
                  };
                }}
                onToggleEditMode={async (judgeId, roundId, coupleNo, isEditing) => {
                  const res = await apiPostJudgeEditMode(judgeId, roundId, coupleNo, isEditing);
                  if (res.state) syncFromState(res.state);
                }}
                onLockPanel={() => handleLockRole(judgePanelMeta.id)}
              />
            ) : (
              <AuthLockGate
                key={`lock-${judgePanelMeta.id}`}
                role={judgePanelMeta.id}
                title={`Judge Panel: ${judgePanelMeta.name}`}
                subtitle={`Enter ${judgePanelMeta.shortName}'s private lock password to enter and submit scores.`}
                accentClass={judgePanelMeta.borderClass}
                onUnlocked={(token) => void handleUnlocked(judgePanelMeta.id, token)}
              />
            ))}

          {activePanel === 'admin' &&
            (unlockedRoles.admin ? (
              <AdminPanel
                state={state}
                onAdminAction={async (endpoint, payload) => {
                  const res = await apiAdminAction(endpoint, payload);
                  if (res.state) syncFromState(res.state);
                  return { ok: res.ok, error: res.error };
                }}
                onConsumeQuestion={async (questionId) => {
                  const updated = await apiConsumeQuizQuestion(questionId);
                  if (updated) syncFromState(updated);
                }}
                onConsumeGkPair={async (pairNo) => {
                  const updated = await apiConsumeGkPair(pairNo);
                  if (updated) syncFromState(updated);
                }}
                onPostStageScore={async (payload: {
                  roundId: 'gkQuiz' | 'matchFollowing' | 'rapidFire';
                  coupleNo: number;
                  perJudgeScore: number;
                  turnRecord?: QuizTurnRecord;
                  addUsedQuestionIds?: number[];
                  addUsedGkPairNos?: number[];
                }) => {
                  const res = await apiPostStageScore(payload);
                  if (res.state) syncFromState(res.state);
                  return { ok: res.ok, error: res.error };
                }}
                onLockAdmin={() => handleLockRole('admin')}
              />
            ) : (
              <AuthLockGate
                key="lock-admin"
                role="admin"
                title="Exclusive Admin Panel & Stage Control"
                subtitle="Restricted organizer control center: pending verifier, silent mark editor, edit history, Stage & Quizzes, Surprise Round, Live/Upcoming control, and Pool Reset."
                onUnlocked={(token) => void handleUnlocked('admin', token)}
              />
            ))}
        </main>

        <footer className="relative z-10 border-t border-amber-400/20 bg-[#030920]/95 py-4 px-4 text-center space-y-1.5">
          <div className="text-[11px] text-amber-300/90 font-semibold tracking-wider">
            {EVENT_LEADERSHIP.presenter} • {EVENT_LEADERSHIP.motto}
          </div>
          <div className="pt-1.5 border-t border-white/10 max-w-md mx-auto space-y-0.5">
            <div className="text-xs sm:text-sm font-extrabold text-white tracking-wide">
              Made by Saksham Sujas Shah
            </div>
            <div className="text-xs sm:text-sm font-bold text-amber-200 tabular-nums">
              Contact:{' '}
              <a href="tel:7875385656" className="hover:underline">
                7875385656
              </a>{' '}
              /{' '}
              <a href="tel:8411035656" className="hover:underline">
                8411035656
              </a>
            </div>
          </div>
        </footer>
      </div>

      {showCreditPopup && (
        <DeveloperCreditModal onClose={() => setShowCreditPopup(false)} />
      )}
    </div>
  );
};

export default App;
