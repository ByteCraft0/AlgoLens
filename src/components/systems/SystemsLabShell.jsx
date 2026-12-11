import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Target } from 'lucide-react';
import { loadChallengesForFilter } from '../../learning/questionBankLoader.js';
import {
  getLearningAttempts,
  markMistakeResolved,
  recordLearningAttempt,
  recordMistakeEntry,
} from '../../learning/learningStorage.js';
import { ChallengeCard } from '../learning/ChallengeCard.jsx';

export function SystemsLabShell({
  title,
  subtitle,
  icon: Icon,
  accentClass = 'text-cyan-400 light:text-cyan-700',
  algorithmId,
  relatedWorkspaceLink = null,
  presets = [],
  activePresetId = null,
  onSelectPreset = null,
  onReset = null,
  telemetry = [],
  complexityNote = '',
  children,
}) {
  const [challenges, setChallenges] = useState([]);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [showPractice, setShowPractice] = useState(false);

  useEffect(() => {
    let active = true;
    if (!algorithmId) return undefined;
    loadChallengesForFilter({ categoryKey: 'systems', algorithmId }).then((items) => {
      if (active) setChallenges(items);
    });
    return () => {
      active = false;
    };
  }, [algorithmId]);

  const handleRecordAttempt = ({ challenge, learnerAnswer, evaluation, hintsUsed }) => {
    recordLearningAttempt({
      challengeId: challenge.id,
      algorithmId: challenge.algorithmId,
      categoryKey: challenge.categoryKey,
      challengeType: challenge.type,
      difficulty: challenge.difficulty,
      learningObjective: challenge.learningObjective,
      isCorrect: evaluation.isCorrect,
      hintsUsed,
    });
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
  };

  const activeChallenge = challenges[challengeIdx] || null;
  const attemptsCount = getLearningAttempts().filter((a) => a.algorithmId === algorithmId).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#30363D] light:border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <Link
              to="/labs"
              className="inline-flex items-center gap-1.5 text-cyan-400 light:text-cyan-700 hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Laboratories</span>
            </Link>
            {relatedWorkspaceLink && (
              <Link
                to={relatedWorkspaceLink.to}
                className="text-[#8B949E] light:text-slate-600 hover:text-cyan-400 light:hover:text-cyan-700 underline"
              >
                {relatedWorkspaceLink.label}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-2">
            {Icon && <Icon className={`w-5 h-5 ${accentClass}`} />}
            <h1 className="text-xl sm:text-2xl font-bold text-[#E6EDF3] light:text-slate-900">
              {title}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 max-w-3xl">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-xs font-medium text-[#E6EDF3] light:text-slate-800 hover:border-cyan-400"
            >
              Reset Lab
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPractice((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-xs font-semibold text-cyan-300 light:text-cyan-800 hover:bg-cyan-500/20"
          >
            <Target className="w-3.5 h-3.5" />
            <span>
              {showPractice ? 'Hide Challenges' : `Lab Challenges (${challenges.length})`}
              {attemptsCount > 0 ? ` · ${attemptsCount} tries` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Presets Row */}
      {presets.length > 0 && onSelectPreset && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[#8B949E] light:text-slate-600">Experiment Presets:</span>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPreset(p)}
              className={`px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                activePresetId === p.id
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                  : 'border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Telemetry Strip */}
      {telemetry.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {telemetry.map((t) => (
            <div
              key={t.label}
              className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-3 py-2"
            >
              <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600 truncate">
                {t.label}
              </div>
              <div className="text-sm sm:text-base font-bold font-mono text-[#E6EDF3] light:text-slate-900 tabular-nums">
                {t.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Lab Content */}
      {children}

      {/* Integrated P04 Challenges Drawer */}
      {showPractice && activeChallenge && (
        <div className="space-y-3 pt-2 border-t border-[#30363D] light:border-slate-200">
          <div className="flex items-center justify-between text-xs font-mono text-[#8B949E]">
            <span>
              Systems Learning Challenge {challengeIdx + 1} of {challenges.length}
            </span>
            <Link to="/practice" className="text-cyan-400 light:text-cyan-700 hover:underline">
              All Challenges in Practice Arena →
            </Link>
          </div>
          <ChallengeCard
            compact
            challenge={activeChallenge}
            onAttemptRecorded={handleRecordAttempt}
            showNextButton={challenges.length > 1}
            onNext={() => setChallengeIdx((i) => (i + 1) % challenges.length)}
          />
        </div>
      )}

      {/* Complexity & Educational Notes */}
      {complexityNote && (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
          <span className="font-mono font-semibold text-[#E6EDF3] light:text-slate-900">
            Complexity &amp; Engineering Notes:{' '}
          </span>
          {complexityNote}
        </div>
      )}
    </div>
  );
}
