import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Cpu, Play, Sparkles, Terminal } from 'lucide-react';
import { loadChallengesForFilter } from '../../learning/questionBankLoader.js';
import {
  buildPredictionFromExecutionFrames,
  getPredictionCapability,
} from '../../learning/predictionEngine.js';
import {
  getLearningAttempts,
  markMistakeResolved,
  recordLearningAttempt,
  recordMistakeEntry,
} from '../../learning/learningStorage.js';
import { computeAlgorithmMastery } from '../../learning/masteryModel.js';
import { getLocalDateKey } from '../../services/storageService.js';
import { ChallengeCard } from './ChallengeCard.jsx';

const SYSTEMS_LAB_LINKS = {
  'trie-insertion': { label: 'Trie Autocomplete Lab', to: '/labs/autocomplete' },
  'trie-searching': { label: 'Trie Autocomplete Lab', to: '/labs/autocomplete' },
  'trie-prefix-matching': { label: 'Trie Autocomplete Lab', to: '/labs/autocomplete' },
  dijkstra: { label: 'Dijkstra & A* Route Planner Lab', to: '/labs/pathfinding' },
  'hash-separate-chaining': { label: 'Consistent Hashing Lab', to: '/labs/consistent-hashing' },
  'hash-linear-probing': { label: 'Consistent Hashing Lab', to: '/labs/consistent-hashing' },
  'hash-quadratic-probing': { label: 'Consistent Hashing Lab', to: '/labs/consistent-hashing' },
  'hash-double-hashing': { label: 'Consistent Hashing Lab', to: '/labs/consistent-hashing' },
  'doubly-linked-list-insertion': { label: 'LRU Cache & Memory Lab', to: '/labs/lru-cache' },
  'doubly-linked-list-deletion': { label: 'LRU Cache & Memory Lab', to: '/labs/lru-cache' },
  'doubly-linked-list-traversal': { label: 'LRU Cache & Memory Lab', to: '/labs/lru-cache' },
  'doubly-linked-list-reversal': { label: 'LRU Cache & Memory Lab', to: '/labs/lru-cache' },
};

export function WorkspacePracticeTab({
  algorithmId,
  categoryKey,
  algorithmTitle,
  predictionContext = null,
}) {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [attempts, setAttempts] = useState(getLearningAttempts);
  const [predictionSolved, setPredictionSolved] = useState(false);

  const [loadedAlgorithm, setLoadedAlgorithm] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [scopeEpoch, setScopeEpoch] = useState(0);

  const scopeRef = useRef(0);
  const ownerRef = useRef(null);

  const owner = useMemo(
    () => ({ algorithmId, scopeEpoch }),
    [algorithmId, scopeEpoch]
  );

  useLayoutEffect(() => {
    ownerRef.current = owner;

    return () => {
      if (ownerRef.current === owner) {
        ownerRef.current = null;
      }
    };
  }, [owner]);



  useEffect(() => {
    let active = true;

    setLoading(true);
    setSelectedIdx(0);
    setLoadedAlgorithm(null);
    setChallenges([]);
    setLoadError('');

    Promise.resolve()
      .then(() => loadChallengesForFilter({ algorithmId }))
      .then(items => {
        if (!active) return;

        if (!Array.isArray(items)) {
          throw new Error('Invalid challenge collection.');
        }

        setChallenges(
          items.filter(item =>
            item?.algorithmId === algorithmId
          )
        );

        setLoadedAlgorithm(algorithmId);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;

        setChallenges([]);
        setLoadError(
          'Unable to load practice challenges.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [algorithmId]);

  useEffect(() => {
    const refresh = event => {
      if (event?.detail?.area === 'scope') {
        scopeRef.current += 1;
        ownerRef.current = null;

        setScopeEpoch(scopeRef.current);
        setSelectedIdx(0);
        setPredictionSolved(false);
      }

      setAttempts(getLearningAttempts());
    };
    window.addEventListener('algolens:storage-updated', refresh);
    return () => window.removeEventListener('algolens:storage-updated', refresh);
  }, []);

  const mastery = useMemo(
    () => computeAlgorithmMastery(algorithmId, attempts, getLocalDateKey()),
    [algorithmId, attempts]
  );

  const predictionCap = useMemo(() => getPredictionCapability(algorithmId), [algorithmId]);

  const predictionFrames = predictionContext?.frames;
  const predictionStep = predictionContext?.stepIndex ?? 0;

  const predictionOwnerRef = useRef(null);
  const [predictionRevision, setPredictionRevision] = useState(0);

  const predictionOwner = useMemo(
    () => ({
      owner,
      categoryKey,
      frames: predictionFrames,
      step: predictionStep,
    }),
    [owner, categoryKey, predictionFrames, predictionStep]
  );

  useLayoutEffect(() => {
    predictionOwnerRef.current = predictionOwner;

    setPredictionSolved(false);
    setPredictionRevision(previous => previous + 1);

    return () => {
      if (predictionOwnerRef.current === predictionOwner) {
        predictionOwnerRef.current = null;
      }
    };
  }, [predictionOwner]);

  const livePrediction = useMemo(() => {
    if (!predictionFrames || !predictionCap.supported) return null;

    return buildPredictionFromExecutionFrames({
      algorithmId,
      categoryKey,
      frames: predictionFrames,
      currentStepIndex: predictionStep,
      seed: `ws-${algorithmId}-${predictionStep}`,
    });
  }, [
    algorithmId,
    categoryKey,
    predictionCap.supported,
    predictionFrames,
    predictionStep,
  ]);

  const ownsPrediction = () =>
    ownerRef.current === owner &&
    scopeRef.current === scopeEpoch &&
    predictionOwnerRef.current === predictionOwner;

  const handleRecordAttempt = ({ challenge, learnerAnswer, evaluation, hintsUsed }) => {
    if (
      ownerRef.current !== owner ||
      owner.algorithmId !== algorithmId ||
      owner.scopeEpoch !== scopeEpoch ||
      scopeRef.current !== scopeEpoch ||
      challenge?.algorithmId !== algorithmId ||
      evaluation?.validSubmission !== true
    ) return false;
    const next = recordLearningAttempt({
      challengeId: challenge.id,
      algorithmId: challenge.algorithmId,
      categoryKey: challenge.categoryKey,
      challengeType: challenge.type,
      difficulty: challenge.difficulty,
      learningObjective: challenge.learningObjective,
      isCorrect: evaluation.isCorrect,
      hintsUsed,
    });
    setAttempts(next);

    if (evaluation.isCorrect) {
      markMistakeResolved(challenge.id);
    } else {
      recordMistakeEntry({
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
    }

    return true;
  };

  const systemsLabLink = SYSTEMS_LAB_LINKS[algorithmId] || null;
  const activeChallenge =
    !loading && loadedAlgorithm === algorithmId
      ? challenges[selectedIdx] || null
      : null;

  return (
    <div className="space-y-5">
      {loadError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 light:text-rose-800"
        >
          {loadError}
        </div>
      )}

      {/* Header Summary */}
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700">
            <Award className="w-4 h-4" />
            <span>Mastery Status: {mastery.label}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[#E6EDF3] light:text-slate-900">
            Practice: {algorithmTitle || algorithmId}
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            {mastery.reason}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {systemsLabLink && (
            <Link
              to={systemsLabLink.to}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-xs font-medium text-cyan-300 light:text-cyan-800 hover:bg-cyan-500/20"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{systemsLabLink.label}</span>
            </Link>
          )}
          <Link
            to="/practice"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#212830] light:bg-slate-100 text-xs font-medium text-[#E6EDF3] light:text-slate-800 hover:border-cyan-400"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Open Practice Arena</span>
          </Link>
        </div>
      </div>

      {/* Live Execution-Frame Prediction */}
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400 light:text-amber-700">
            <Sparkles className="w-4 h-4" />
            <span>Predict the Next Step (Live Execution Frame)</span>
          </div>
          {predictionContext?.onStepForward && (
            <button
              type="button"
              onClick={() => {
                if (!ownsPrediction()) return;

                setPredictionSolved(false);
                predictionContext.onStepForward();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#212830] light:bg-slate-100 text-xs font-medium text-[#E6EDF3] light:text-slate-800 hover:border-cyan-400"
            >
              <Play className="w-3 h-3" />
              <span>Advance 1 Execution Step</span>
            </button>
          )}
        </div>

        {!predictionCap.supported ? (
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Live step prediction is not enabled for <code className="font-mono">{algorithmId}</code>: {predictionCap.reason}
          </p>
        ) : !predictionContext?.frames ? (
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Switch to Visualize mode to run an execution trace, or use the curated challenges below.
          </p>
        ) : livePrediction?.supported && livePrediction.challenge ? (
          <div className="space-y-3">
            <ChallengeCard
              key={`${scopeEpoch}-${predictionRevision}-${livePrediction.challenge.id}`}
              compact
              challenge={livePrediction.challenge}
              onAttemptRecorded={payload => {
                if (
                  !ownsPrediction() ||
                  payload?.challenge !== livePrediction.challenge ||
                  payload?.evaluation?.validSubmission !== true
                ) return;

                const recorded = handleRecordAttempt(payload);

                if (
                  recorded &&
                  ownsPrediction() &&
                  payload.evaluation.isCorrect === true
                ) {
                  setPredictionSolved(true);
                }
              }}
            />
            {predictionSolved && predictionContext?.onStepForward && (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!ownsPrediction()) return;

                    setPredictionSolved(false);
                    predictionContext.onStepForward();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-semibold text-emerald-300 light:text-emerald-800"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume &amp; Reveal Next Step</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            {livePrediction?.reason || 'Execution trace is at the final frame. Reset or step back in Visualize mode to predict another step.'}
          </p>
        )}
      </div>

      {/* Algorithm Challenges */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
            Algorithm Challenges ({challenges.length})
          </h3>
          {challenges.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {challenges.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                    idx === selectedIdx
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-semibold'
                      : 'border-[#30363D] light:border-slate-300 text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3]'
                  }`}
                >
                  Q{idx + 1} · {c.type}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 text-xs font-mono text-[#8B949E]">
            Loading algorithm challenges...
          </div>
        ) : activeChallenge ? (
          <ChallengeCard
            key={`${scopeEpoch}-${activeChallenge.id}`}
              challenge={activeChallenge}
            onAttemptRecorded={handleRecordAttempt}
            showNextButton={challenges.length > 1}
            onNext={() => setSelectedIdx((i) => (i + 1) % challenges.length)}
          />
        ) : (
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 text-xs text-[#8B949E] light:text-slate-600">
            No standalone challenges found for <code className="font-mono">{algorithmId}</code>. Visit the Practice Arena for full category sessions.
          </div>
        )}
      </div>
    </div>
  );
}
