import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  CURRICULUM_CATEGORY_KEYS,
  loadChallengesForFilter,
} from '../learning/questionBankLoader.js';
import {
  deletePracticeSessionSnapshot,
  getLearningAttempts,
  getMistakeHistory,
  getSavedPracticeSessions,
  markMistakeResolved,
  recordLearningAttempt,
  recordMistakeEntry,
  savePracticeSessionSnapshot,
} from '../learning/learningStorage.js';
import { summarizeMasteryPortfolio } from '../learning/masteryModel.js';
import { buildRevisionRecommendations } from '../learning/revisionScheduler.js';
import {
  advanceSessionIndex,
  createPracticeSession,
  pausePracticeSession,
  resumePracticeSession,
  skipSessionChallenge,
  submitSessionAnswer,
  summarizePracticeSession,
} from '../learning/practiceSession.js';
import { getLocalDateKey } from '../services/storageService.js';
import { ChallengeCard } from '../components/learning/ChallengeCard.jsx';
import { ComplexityExplorerWidget } from '../components/learning/ComplexityExplorerWidget.jsx';

const CATEGORY_LABELS = {
  all: 'All Categories',
  sorting: 'Sorting',
  searching: 'Searching',
  twoPointers: 'Two Pointers',
  slidingWindow: 'Sliding Window',
  strings: 'Strings',
  dataStructures: 'Linked Structures',
  trees: 'Trees',
  hashing: 'Hashing',
  graphs: 'Graphs',
  advanced: 'Advanced Algorithms',
  systems: 'Real-World Systems Labs',
  experiments: 'Race & Stress Labs',
};

const PAGE_SIZE = 25;

const ARENA_TABS = [
  { id: 'browse', label: 'Challenge Browser', icon: BookOpen },
  { id: 'session', label: 'Guided Practice', icon: Target },
  { id: 'complexity', label: 'Complexity Lab', icon: BarChart3 },
  { id: 'revision', label: 'Revision & Mistakes', icon: RefreshCw },
];

export default function PracticeArenaPage() {
  const [activeTab, setActiveTab] = useState('browse');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [completionFilter, setCompletionFilter] = useState('all');
  const [algorithmFilter, setAlgorithmFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadedFilterKey, setLoadedFilterKey] = useState(null);
  const [challengeLoadError, setChallengeLoadError] = useState('');
  const [selectedChallengeId, setSelectedChallengeId] = useState(null);

  const [attempts, setAttempts] = useState(getLearningAttempts);
  const [mistakes, setMistakes] = useState(getMistakeHistory);
  const [savedSessions, setSavedSessions] = useState(getSavedPracticeSessions);

  // Guided session state
  const [sessionPreset, setSessionPreset] = useState('quick');
  const [activeSession, setActiveSession] = useState(null);
  const [sessionChallengesMap, setSessionChallengesMap] = useState(new Map());
  const [retryMistakeChallenge, setRetryMistakeChallenge] = useState(null);

  const [operationError, setOperationError] = useState('');
  const [scopeEpoch, setScopeEpoch] = useState(0);

  const mountedRef = useRef(false);
  const operationRef = useRef(0);
  const scopeEpochRef = useRef(0);
  const activeSessionRef = useRef(null);

  useLayoutEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  function ownsScope() {
    return (
      mountedRef.current &&
      scopeEpoch === scopeEpochRef.current
    );
  }

  function ownsSession() {
    return (
      ownsScope() &&
      activeSession !== null &&
      activeSessionRef.current === activeSession
    );
  }

  function beginOperation() {
    if (!ownsScope()) return null;

    setOperationError('');
    return ++operationRef.current;
  }

  function ownsOperation(owner) {
    return (
      owner !== null &&
      ownsScope() &&
      operationRef.current === owner
    );
  }

  function reportOperationError(owner, error) {
    if (!ownsOperation(owner)) return;

    setOperationError(
      typeof error?.message === 'string'
        ? error.message.slice(0, 300)
        : 'Unable to complete the practice operation.'
    );
  }

  useLayoutEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      operationRef.current += 1;
    };
  }, []);

  useEffect(() => {
    const refresh = event => {
      if (event?.detail?.area === 'scope') {
        operationRef.current += 1;
        scopeEpochRef.current += 1;

        setScopeEpoch(scopeEpochRef.current);

        activeSessionRef.current = null;
        setActiveSession(null);
        setSessionChallengesMap(new Map());
        setRetryMistakeChallenge(null);
        setSelectedChallengeId(null);
        setOperationError('');
        setActiveTab('browse');
      }

      setAttempts(getLearningAttempts());
      setMistakes(getMistakeHistory());
      setSavedSessions(getSavedPracticeSessions());
    };
    window.addEventListener('algolens:storage-updated', refresh);
    return () => window.removeEventListener('algolens:storage-updated', refresh);
  }, []);

  const currentFilterKey = JSON.stringify([
    categoryFilter,
    typeFilter,
  ]);

  const challengesReady =
    !loading &&
    loadedFilterKey === currentFilterKey;

  useEffect(() => {
    let active = true;

    setLoading(true);
    setChallengeLoadError('');
    setChallenges([]);
    setLoadedFilterKey(null);

    Promise.resolve()
      .then(() => loadChallengesForFilter({
        categoryKey: categoryFilter,
        challengeType: typeFilter,
      }))
      .then(loaded => {
        if (!active) return;

        if (!Array.isArray(loaded)) {
          throw new Error('Invalid challenge collection.');
        }

        setChallenges(loaded);
        setLoadedFilterKey(
          JSON.stringify([categoryFilter, typeFilter])
        );
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;

        setChallenges([]);
        setChallengeLoadError(
          'Unable to load challenges. Change the filter or reopen Practice Arena to retry.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [categoryFilter, typeFilter]);

  const attemptStatusByChallenge = useMemo(() => {
    const map = new Map();
    for (const att of attempts) {
      const prev = map.get(att.challengeId);
      if (!prev) map.set(att.challengeId, att.isCorrect ? 'solved' : 'needs-review');
      else if (att.isCorrect) map.set(att.challengeId, 'solved');
    }
    return map;
  }, [attempts]);

  const availableAlgorithmIds = useMemo(() => {
    const ids = Array.from(new Set(challenges.map((c) => c.algorithmId))).sort();
    return ids;
  }, [challenges]);

  const filteredChallenges = useMemo(() => {
    if (!challengesReady) return [];

    const q = searchQuery.trim().toLowerCase();
    return challenges.filter((c) => {
      if (difficultyFilter !== 'all' && c.difficulty !== difficultyFilter) return false;
      if (algorithmFilter !== 'all' && c.algorithmId !== algorithmFilter) return false;
      const status = attemptStatusByChallenge.get(c.id) || 'unsolved';
      if (completionFilter === 'unsolved' && status !== 'unsolved') return false;
      if (completionFilter === 'solved' && status !== 'solved') return false;
      if (completionFilter === 'needs-review' && status !== 'needs-review') return false;
      if (q) {
        const hay = `${c.question || ''} ${c.algorithmId || ''} ${c.learningObjective || ''} ${(c.tags || []).join(' ')} ${c.id || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [challengesReady, challenges, difficultyFilter, algorithmFilter, completionFilter, attemptStatusByChallenge, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredChallenges.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedChallenges = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredChallenges.slice(start, start + PAGE_SIZE);
  }, [filteredChallenges, safePage]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, typeFilter, difficultyFilter, completionFilter, algorithmFilter, searchQuery]);

  const activeBrowserChallenge = useMemo(() => {
    if (filteredChallenges.length === 0) return null;
    return filteredChallenges.find((c) => c.id === selectedChallengeId) || filteredChallenges[0];
  }, [filteredChallenges, selectedChallengeId]);

  const portfolio = useMemo(
    () => summarizeMasteryPortfolio(attempts, getLocalDateKey()),
    [attempts]
  );

  const revisions = useMemo(
    () => buildRevisionRecommendations({ attempts, mistakes }),
    [attempts, mistakes]
  );

  const handleRecordAttempt = useCallback(({ challenge, learnerAnswer, evaluation, hintsUsed }) => {
    if (
      !mountedRef.current ||
      scopeEpoch !== scopeEpochRef.current
    ) return;

    const nextAttempts = recordLearningAttempt({
      challengeId: challenge.id,
      algorithmId: challenge.algorithmId,
      categoryKey: challenge.categoryKey,
      challengeType: challenge.type,
      difficulty: challenge.difficulty,
      learningObjective: challenge.learningObjective,
      isCorrect: evaluation.isCorrect,
      hintsUsed,
    });
    setAttempts(nextAttempts);

    if (evaluation.isCorrect) {
      setMistakes(markMistakeResolved(challenge.id));
    } else {
      const nextMistakes = recordMistakeEntry({
        challengeId: challenge.id,
        algorithmId: challenge.algorithmId,
        categoryKey: challenge.categoryKey,
        challengeType: challenge.type,
        question: challenge.question,
        learnerAnswer,
        learnerAnswerSummary: String(learnerAnswer ?? ''),
        correctAnswerSummary: evaluation.correctSummary,
        explanation: challenge.explanation,
        hintsUsed,
      });
      setMistakes(nextMistakes);
    }
  }, [scopeEpoch]);

  const startGuidedSession = async (scope = 'filtered') => {
    const owner = beginOperation();

    if (owner === null) return;

    try {
      const pool =
        scope === 'revision'
          ? await loadChallengesForFilter({
              categoryKey: 'all',
              challengeType: 'all',
            })
          : filteredChallenges;

      if (!ownsOperation(owner)) return;

      if (!Array.isArray(pool)) {
        throw new Error('Invalid challenge collection.');
      }

      const targetPool =
        scope === 'revision'
          ? pool.filter(c =>
              revisions.some(
                r => r.algorithmId === c.algorithmId
              )
            )
          : pool;

      if (targetPool.length === 0) {
        throw new Error(
          scope === 'revision'
            ? 'No matching revision challenges are available.'
            : 'No challenges match the selected filters.'
        );
      }

      const session = createPracticeSession({
        challenges: targetPool,
        preset: sessionPreset,
        scope,
        categoryKey: categoryFilter,
        seed: `arena-${categoryFilter}-${sessionPreset}-${Date.now()}`,
      });

      if (!ownsOperation(owner)) return;

      savePracticeSessionSnapshot(session);

      setSessionChallengesMap(
        new Map(targetPool.map(c => [c.id, c]))
      );

      activeSessionRef.current = session;
      setActiveSession(session);
      setSavedSessions(getSavedPracticeSessions());
      setRetryMistakeChallenge(null);
      setActiveTab('session');
    } catch (error) {
      reportOperationError(owner, error);
    }
  };

  const resumeSavedSession = async (snap) => {
    const owner = beginOperation();

    if (owner === null) return;

    try {
      if (
        !snap ||
        !Array.isArray(snap.challengeIds) ||
        snap.challengeIds.length === 0
      ) {
        throw new Error('Invalid saved practice session.');
      }

      const all = await loadChallengesForFilter({
        categoryKey: 'all',
        challengeType: 'all',
      });

      if (!ownsOperation(owner)) return;

      if (!Array.isArray(all)) {
        throw new Error('Invalid challenge collection.');
      }

      const map = new Map(
        all.map(c => [c.id, c])
      );

      if (
        snap.challengeIds.some(id => !map.has(id))
      ) {
        throw new Error(
          'This saved session contains unavailable challenges.'
        );
      }

      const resumed = resumePracticeSession(snap);

      if (!ownsOperation(owner)) return;

      savePracticeSessionSnapshot(resumed);

      setSessionChallengesMap(map);
      activeSessionRef.current = resumed;
      setActiveSession(resumed);
      setSavedSessions(getSavedPracticeSessions());
      setRetryMistakeChallenge(null);
      setActiveTab('session');
    } catch (error) {
      reportOperationError(owner, error);
    }
  };

  const handleOpenMistakeRetry = async (mistake) => {
    const owner = beginOperation();

    if (owner === null) return;

    setRetryMistakeChallenge(null);

    try {
      if (!mistake?.challengeId) {
        throw new Error('Invalid mistake reference.');
      }

      const items = await loadChallengesForFilter({
        categoryKey: mistake.categoryKey || 'all',
        algorithmId: mistake.algorithmId,
      });

      if (!ownsOperation(owner)) return;

      if (!Array.isArray(items)) {
        throw new Error('Invalid challenge collection.');
      }

      const found = items.find(
        c => c.id === mistake.challengeId
      );

      if (!found) {
        throw new Error(
          'The original challenge is no longer available.'
        );
      }

      setRetryMistakeChallenge(found);
    } catch (error) {
      reportOperationError(owner, error);
    }
  };

  const currentSessionChallenge = activeSession
    ? sessionChallengesMap.get(activeSession.challengeIds[activeSession.currentIndex]) || null
    : null;

  const sessionSummary = activeSession ? summarizePracticeSession(activeSession) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#2B313A] light:border-slate-200 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700">
            <Sparkles className="w-4 h-4" />
            <span>P04 Interactive Learning Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Practice Arena
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 max-w-2xl">
            Master algorithms through step prediction, C debugging exercises, concept checks, complexity scaling, and evidence-based revision.
          </p>
        </div>

        {/* Real Account Mastery Summary */}
        <div className="grid grid-cols-3 gap-2.5 text-xs font-mono">
          <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-3 py-2">
            <div className="text-[#8B949E] light:text-slate-600">Attempts</div>
            <div className="text-base font-bold text-[#E6EDF3] light:text-slate-900 tabular-nums">
              {portfolio.totalAttempts}
            </div>
          </div>
          <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-3 py-2">
            <div className="text-[#8B949E] light:text-slate-600">Independent</div>
            <div className="text-base font-bold text-emerald-400 light:text-emerald-700 tabular-nums">
              {portfolio.independentCorrectTotal}
            </div>
          </div>
          <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-3 py-2">
            <div className="text-[#8B949E] light:text-slate-600">Open Mistakes</div>
            <div className="text-base font-bold text-amber-400 light:text-amber-700 tabular-nums">
              {mistakes.filter((m) => !m.resolvedOnRetry).length}
            </div>
          </div>
        </div>
      </div>

      {/* Arena Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Practice Arena Modes">
        {ARENA_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                operationRef.current += 1;
                setOperationError('');
                setRetryMistakeChallenge(null);
                setActiveTab(tab.id);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                active
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                  : 'border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        </div>
      </div>

      {challengeLoadError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 light:text-rose-800"
        >
          {challengeLoadError}
        </div>
      )}

      {operationError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 light:text-rose-800"
        >
          {operationError}
        </div>
      )}

      {/* Filters (shared by Browser & Guided Session launch) */}
      {(activeTab === 'browse' || activeTab === 'session') && (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#8B949E] light:text-slate-600">
              <Filter className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
              <span>Filter Challenges</span>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-[#8B949E] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search challenges"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedChallengeId(null);
                }}
                placeholder="Search question, algorithm, or tag..."
                className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-[#E6EDF3] light:text-slate-900 placeholder:text-[#8B949E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            <select
              aria-label="Category filter"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setAlgorithmFilter('all');
                setSelectedChallengeId(null);
              }}
              className="rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-2 text-[#E6EDF3] light:text-slate-900"
            >
              <option value="all">All Categories</option>
              {CURRICULUM_CATEGORY_KEYS.map((k) => (
                <option key={k} value={k}>
                  {CATEGORY_LABELS[k] || k}
                </option>
              ))}
              <option value="systems">Real-World Systems Labs</option>
              <option value="experiments">Race &amp; Stress Labs</option>
            </select>

            <select
              aria-label="Challenge type filter"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setSelectedChallengeId(null);
              }}
              className="rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-2 text-[#E6EDF3] light:text-slate-900"
            >
              <option value="all">All Types</option>
              <option value="concept">Concept &amp; Edge-Case</option>
              <option value="debugging">Find the Bug (C)</option>
              <option value="prediction">Output Prediction</option>
              <option value="complexity">Complexity &amp; Trade-off</option>
            </select>

            <select
              aria-label="Difficulty filter"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-2 text-[#E6EDF3] light:text-slate-900"
            >
              <option value="all">All Difficulties</option>
              <option value="beginner">Easy (Beginner)</option>
              <option value="intermediate">Medium (Intermediate)</option>
              <option value="advanced">Hard (Advanced)</option>
            </select>

            <select
              aria-label="Algorithm filter"
              value={algorithmFilter}
              onChange={(e) => setAlgorithmFilter(e.target.value)}
              className="rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-2 text-[#E6EDF3] light:text-slate-900"
            >
              <option value="all">All Algorithms ({availableAlgorithmIds.length})</option>
              {availableAlgorithmIds.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>

            <select
              aria-label="Completion filter"
              value={completionFilter}
              onChange={(e) => setCompletionFilter(e.target.value)}
              className="rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-2 text-[#E6EDF3] light:text-slate-900"
            >
              <option value="all">All Statuses</option>
              <option value="unsolved">Unsolved</option>
              <option value="solved">Solved</option>
              <option value="needs-review">Needs Review</option>
            </select>
          </div>
        </div>
      )}

      {/* TAB 1: Challenge Browser */}
      {activeTab === 'browse' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3 flex flex-col max-h-[680px]">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-[#2B313A] light:border-slate-200 text-xs font-mono text-[#8B949E] shrink-0">
              <span>
                {loading
                  ? 'Loading...'
                  : `${filteredChallenges.length} Challenges`}
              </span>
              <button
                type="button"
                onClick={() => startGuidedSession('filtered')}
                disabled={!challengesReady || filteredChallenges.length === 0}
                className="text-cyan-400 light:text-cyan-700 hover:underline disabled:opacity-40"
              >
                Start Session →
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 py-2 pr-0.5">
              {paginatedChallenges.map((c) => {
                const status = attemptStatusByChallenge.get(c.id);
                const active = activeBrowserChallenge?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedChallengeId(c.id)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs space-y-1 transition-colors ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/10'
                        : 'border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 hover:border-[#3D444D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="uppercase text-cyan-400 light:text-cyan-700">{c.type}</span>
                      {status === 'solved' && (
                        <span className="inline-flex items-center gap-1 text-emerald-400 light:text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> Solved
                        </span>
                      )}
                      {status === 'needs-review' && (
                        <span className="inline-flex items-center gap-1 text-amber-400 light:text-amber-700">
                          <AlertCircle className="w-3 h-3" /> Review
                        </span>
                      )}
                    </div>
                    <div className="font-medium text-[#E6EDF3] light:text-slate-900 line-clamp-2">
                      {c.question}
                    </div>
                    <div className="text-[10px] font-mono text-[#8B949E] light:text-slate-500">
                      {c.algorithmId} · {c.difficulty}
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredChallenges.length > PAGE_SIZE && (
              <div className="pt-2 mt-1 border-t border-[#2B313A] light:border-slate-200 flex items-center justify-between gap-2 text-[11px] font-mono text-[#8B949E] shrink-0">
                <span>
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredChallenges.length)} of{' '}
                  {filteredChallenges.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous challenge page"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 disabled:opacity-40 hover:border-[#484F58]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 tabular-nums">
                    {safePage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    aria-label="Next challenge page"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 disabled:opacity-40 hover:border-[#484F58]"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            {activeBrowserChallenge ? (
              <ChallengeCard
                key={`${scopeEpoch}-${activeBrowserChallenge.id}`}
                challenge={activeBrowserChallenge}
                onAttemptRecorded={handleRecordAttempt}
                showNextButton={filteredChallenges.length > 1}
                onNext={() => {
                  const idx = filteredChallenges.findIndex((c) => c.id === activeBrowserChallenge.id);
                  const next = filteredChallenges[(idx + 1) % filteredChallenges.length];
                  if (next) setSelectedChallengeId(next.id);
                }}
              />
            ) : (
              <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-8 text-center text-xs text-[#8B949E]">
                {loading ? 'Loading challenges...' : 'No challenges match the selected filters.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Guided Practice Sessions */}
      {activeTab === 'session' && (
        <div className="space-y-4">
          {/* Session Launcher */}
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-[#8B949E] light:text-slate-600">Session Length:</span>
              {[
                { id: 'quick', label: 'Quick (5)' },
                { id: 'standard', label: 'Standard (10)' },
                { id: 'extended', label: 'Extended (20)' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSessionPreset(p.id)}
                  className={`px-3 py-1.5 rounded-lg border font-medium ${
                    sessionPreset === p.id
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                      : 'border-[#30363D] light:border-slate-300 text-[#8B949E] light:text-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startGuidedSession('filtered')}
                disabled={!challengesReady || filteredChallenges.length === 0}
                className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#010409] font-semibold text-xs disabled:opacity-40"
              >
                Start Filtered Session
              </button>
              <button
                type="button"
                onClick={() => startGuidedSession('revision')}
                className="px-3.5 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#212830] light:bg-slate-100 text-xs font-semibold text-[#E6EDF3] light:text-slate-800"
              >
                Start Revision Session
              </button>
            </div>
          </div>

          {/* Saved/Paused Sessions */}
          {!activeSession && savedSessions.length > 0 && (
            <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-2">
              <h3 className="text-xs font-mono uppercase text-[#8B949E]">Saved &amp; Paused Sessions</h3>
              <div className="space-y-2">
                {savedSessions.slice(0, 5).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="font-mono">
                      <span className="text-[#E6EDF3] light:text-slate-900 font-semibold capitalize">
                        {s.preset} ({s.challengeIds.length} Qs)
                      </span>
                      <span className="text-[#8B949E] ml-2">
                        Status: {s.status} · Step {s.currentIndex + 1}/{s.challengeIds.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => resumeSavedSession(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-semibold"
                        >
                          <Play className="w-3 h-3" /> Resume
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!ownsScope()) return;

                          operationRef.current += 1;
                          deletePracticeSessionSnapshot(s.id);
                          setSavedSessions(getSavedPracticeSessions());
                        }}
                        className="text-[#8B949E] hover:text-rose-400"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Session Player */}
          {activeSession && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <div>
                  <span className="text-cyan-400 light:text-cyan-700 font-semibold">
                    Question {activeSession.currentIndex + 1} of {activeSession.challengeIds.length}
                  </span>
                  {activeSession.availableCount < activeSession.requestedCount && (
                    <span className="ml-2 text-[#8B949E]">
                      (Capped to {activeSession.availableCount} available validated challenges)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {activeSession.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!ownsSession()) return;

                        operationRef.current += 1;
                        const paused = pausePracticeSession(activeSession);
                        activeSessionRef.current = paused;
                        setActiveSession(paused);
                        savePracticeSessionSnapshot(paused);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800"
                    >
                      <Pause className="w-3 h-3" /> Pause
                    </button>
                  )}
                  {activeSession.status === 'paused' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!ownsSession()) return;

                        operationRef.current += 1;
                        const resumed = resumePracticeSession(activeSession);
                        activeSessionRef.current = resumed;
                        setActiveSession(resumed);
                        savePracticeSessionSnapshot(resumed);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 light:text-cyan-800"
                    >
                      <Play className="w-3 h-3" /> Resume
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!ownsSession()) return;

                      operationRef.current += 1;
                      activeSessionRef.current = null;
                      setActiveSession(null);
                    }}
                    className="px-2.5 py-1 rounded border border-[#30363D] light:border-slate-300 text-[#8B949E]"
                  >
                    Exit Session
                  </button>
                </div>
              </div>

              {activeSession.status === 'paused' ? (
                <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-8 text-center space-y-2">
                  <div className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
                    Practice Session Paused
                  </div>
                  <p className="text-xs text-[#8B949E]">
                    Your progress is saved locally for this account. Click Resume when ready.
                  </p>
                </div>
              ) : activeSession.status === 'completed' ? (
                <div className="rounded-xl border border-emerald-500/40 bg-[#161B22] light:bg-white p-6 space-y-4">
                  <h3 className="text-lg font-bold text-[#E6EDF3] light:text-slate-900">
                    Session Complete
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                    <div className="rounded-lg border border-[#30363D] light:border-slate-200 p-3">
                      <div className="text-[#8B949E]">Independent</div>
                      <div className="text-lg font-bold text-emerald-400 light:text-emerald-700">
                        {sessionSummary.independentCorrect}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#30363D] light:border-slate-200 p-3">
                      <div className="text-[#8B949E]">Guided</div>
                      <div className="text-lg font-bold text-cyan-400 light:text-cyan-700">
                        {sessionSummary.guidedCorrect}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#30363D] light:border-slate-200 p-3">
                      <div className="text-[#8B949E]">Incorrect</div>
                      <div className="text-lg font-bold text-rose-400 light:text-rose-700">
                        {sessionSummary.incorrect}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#30363D] light:border-slate-200 p-3">
                      <div className="text-[#8B949E]">Skipped</div>
                      <div className="text-lg font-bold text-[#8B949E]">{sessionSummary.skipped}</div>
                    </div>
                  </div>
                  {sessionSummary.incorrectIds.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-mono uppercase text-amber-400">
                        Review Incorrect Responses
                      </h4>
                      {sessionSummary.incorrectIds.map((cid) => {
                        const resp = activeSession.responses[cid];
                        const ch = sessionChallengesMap.get(cid);
                        return (
                          <div
                            key={cid}
                            className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3 text-xs space-y-1"
                          >
                            <div className="font-semibold text-[#E6EDF3] light:text-slate-900">
                              {ch?.question || cid}
                            </div>
                            <div className="text-emerald-400 light:text-emerald-700">
                              Expected: {resp?.correctSummary}
                            </div>
                            <div className="text-[#8B949E] light:text-slate-600">{ch?.explanation}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : currentSessionChallenge ? (
                <ChallengeCard
                  key={`${scopeEpoch}-${activeSession.id}-${currentSessionChallenge.id}`}
                  challenge={currentSessionChallenge}
                  onAttemptRecorded={(payload) => {
                    if (
                      !ownsSession() ||
                      activeSession.status !== 'active' ||
                      payload?.challenge?.id !== currentSessionChallenge.id
                    ) return;

                    handleRecordAttempt(payload);

                    if (!ownsSession()) return;
                    const { session: updated } = submitSessionAnswer(
                      activeSession,
                      payload.challenge,
                      payload.learnerAnswer,
                      payload.hintsUsed
                    );
                    activeSessionRef.current = updated;
                    setActiveSession(updated);
                    savePracticeSessionSnapshot(updated);
                  }}
                  onSkip={() => {
                    if (
                      !ownsSession() ||
                      activeSession.status !== 'active'
                    ) return;

                    const skipped = skipSessionChallenge(activeSession, currentSessionChallenge.id);
                    activeSessionRef.current = skipped;
                    setActiveSession(skipped);
                    savePracticeSessionSnapshot(skipped);
                  }}
                  showNextButton
                  onNext={() => {
                    if (
                      !ownsSession() ||
                      activeSession.status !== 'active'
                    ) return;

                    const advanced = advanceSessionIndex(activeSession);
                    activeSessionRef.current = advanced;
                    setActiveSession(advanced);
                    savePracticeSessionSnapshot(advanced);
                  }}
                />
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Complexity Lab */}
      {activeTab === 'complexity' && (
        <div className="space-y-5">
          <ComplexityExplorerWidget />
          <ComplexityQuizSection onAttemptRecorded={handleRecordAttempt} />
        </div>
      )}

      {/* TAB 4: Revision & Mistake Review */}
      {activeTab === 'revision' && (
        <div className="space-y-6">
          {/* Revision Recommendations */}
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
              Revision Recommendations ({revisions.length})
            </h2>
            {revisions.length === 0 ? (
              <p className="text-xs text-[#8B949E] light:text-slate-600">
                No revision items due right now. Practice challenges to build an evidence-based schedule.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {revisions.map((rec) => (
                  <div
                    key={rec.algorithmId}
                    className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3.5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono">
                      <span className="font-bold text-[#E6EDF3] light:text-slate-900">
                        {rec.algorithmId}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 light:text-amber-800 uppercase text-[10px]">
                        {rec.dueStatus.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[#8B949E] light:text-slate-600">{rec.reason}</p>
                    <button
                      type="button"
                      onClick={() => {
                        if (!ownsScope()) return;

                        operationRef.current += 1;
                        setRetryMistakeChallenge(null);
                        setCategoryFilter(rec.categoryKey || 'all');
                        setAlgorithmFilter(rec.algorithmId);
                        setActiveTab('browse');
                      }}
                      className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline"
                    >
                      Practice {rec.algorithmId} →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Retry Drawer for Mistake */}
          {retryMistakeChallenge && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-amber-400">
                <span>Retrying Recorded Mistake</span>
                <button
                  type="button"
                  onClick={() => {
                    operationRef.current += 1;
                    setRetryMistakeChallenge(null);
                  }}
                  className="text-[#8B949E] hover:text-[#E6EDF3]"
                >
                  Close Retry
                </button>
              </div>
              <ChallengeCard
                key={`${scopeEpoch}-${retryMistakeChallenge.id}`}
                challenge={retryMistakeChallenge}
                onAttemptRecorded={handleRecordAttempt}
              />
            </div>
          )}

          {/* Mistake History */}
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
              Mistake History ({mistakes.length})
            </h2>
            {mistakes.length === 0 ? (
              <p className="text-xs text-[#8B949E] light:text-slate-600">
                No mistakes recorded for this account.
              </p>
            ) : (
              <div className="space-y-2.5">
                {mistakes.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                      <span className="font-semibold text-[#E6EDF3] light:text-slate-900">
                        {m.algorithmId} · {m.categoryKey}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[#8B949E]">{m.localDay}</span>
                        {m.resolvedOnRetry ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 light:text-emerald-800">
                            Resolved
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenMistakeRetry(m)}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-300 light:text-amber-800 font-semibold hover:bg-amber-500/25"
                          >
                            <RotateCcw className="w-3 h-3" /> Retry
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[#C9D1D9] light:text-slate-800 font-medium">{m.question}</div>
                    <div className="text-rose-300 light:text-rose-700">
                      Your answer: {m.learnerAnswerSummary || '—'}
                    </div>
                    <div className="text-emerald-300 light:text-emerald-700">
                      Correct answer: {m.correctAnswerSummary}
                    </div>
                    <div className="text-[#8B949E] light:text-slate-600">{m.explanation}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ComplexityQuizSection({ onAttemptRecorded }) {
  const [items, setItems] = useState([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    let active = true;
    loadChallengesForFilter({
      categoryKey: 'all',
      challengeType: 'complexity',
    })
      .then(res => {
        if (active) {
          setItems(Array.isArray(res) ? res : []);
        }
      })
      .catch(() => {
        if (active) setItems([]);
      });
    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0) return null;
  const active = items[idx] || items[0];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono text-[#8B949E]">
        <span>Complexity Challenges ({idx + 1}/{items.length})</span>
      </div>
      <ChallengeCard
        challenge={active}
        onAttemptRecorded={onAttemptRecorded}
        showNextButton={items.length > 1}
        onNext={() => setIdx((i) => (i + 1) % items.length)}
      />
    </div>
  );
}
