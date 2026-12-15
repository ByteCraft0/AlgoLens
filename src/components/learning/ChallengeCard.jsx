import { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bug,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { ANSWER_FORMATS } from '../../learning/challengeContract.js';
import { evaluateChallengeAnswer } from '../../learning/validator.js';
import { getRevealedHints, MAX_HINT_LEVEL, revealNextHintCount } from '../../learning/hintEngine.js';

const DIFFICULTY_BADGE = {
  beginner: 'bg-emerald-500/15 text-emerald-300 light:text-emerald-800 border-emerald-500/30',
  intermediate: 'bg-amber-500/15 text-amber-300 light:text-amber-800 border-amber-500/30',
  advanced: 'bg-rose-500/15 text-rose-300 light:text-rose-800 border-rose-500/30',
};

export function ChallengeCard({
  challenge,
  onAttemptRecorded,
  onSkip,
  onNext,
  showNextButton = false,
  compact = false,
}) {
  const [singleChoice, setSingleChoice] = useState('');
  const [multiChoice, setMultiChoice] = useState([]);
  const [boolChoice, setBoolChoice] = useState(null);
  const [numericInput, setNumericInput] = useState('');
  const [orderingItems, setOrderingItems] = useState([]);
  const [selectedLine, setSelectedLine] = useState(null);
  const [selectedFix, setSelectedFix] = useState('');
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [evaluation, setEvaluation] = useState(null);
  const submittedRef = useRef(false);
  const answerLocked = Boolean(evaluation?.validSubmission);

  useLayoutEffect(() => {
    submittedRef.current = false;
    setSingleChoice('');
    setMultiChoice([]);
    setBoolChoice(null);
    setNumericInput('');
    setOrderingItems(
      challenge?.answerFormat === ANSWER_FORMATS.ORDERING && Array.isArray(challenge.options)
        ? challenge.options.map((o) => o.id)
        : []
    );
    setSelectedLine(null);
    setSelectedFix('');
    setHintsRevealed(0);
    setEvaluation(null);
  }, [challenge?.id, challenge?.answerFormat, challenge?.options]);

  if (!challenge) return null;

  const isDebug =
    challenge.answerFormat === ANSWER_FORMATS.LINE_SELECT ||
    challenge.answerFormat === ANSWER_FORMATS.LINE_AND_FIX;

  const codeLines = isDebug && typeof challenge.code === 'string' ? challenge.code.split('\n') : [];
  const revealedHints = getRevealedHints(challenge, hintsRevealed);

  const toggleMulti = (id) => {
    if (submittedRef.current) return;
    setMultiChoice((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const moveOrderItem = (idx, dir) => {
    if (submittedRef.current) return;

    if (
      !Number.isInteger(idx) ||
      idx < 0 ||
      idx >= orderingItems.length
    ) return;
    const target = idx + dir;
    if (target < 0 || target >= orderingItems.length) return;
    setOrderingItems((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const buildCurrentAnswer = () => {
    switch (challenge.answerFormat) {
      case ANSWER_FORMATS.SINGLE_CHOICE:
        return singleChoice;
      case ANSWER_FORMATS.MULTI_SELECT:
        return multiChoice;
      case ANSWER_FORMATS.TRUE_FALSE:
        return boolChoice;
      case ANSWER_FORMATS.NUMERIC:
        return numericInput;
      case ANSWER_FORMATS.ORDERING:
        return orderingItems;
      case ANSWER_FORMATS.LINE_SELECT:
        return selectedLine;
      case ANSWER_FORMATS.LINE_AND_FIX:
        return { line: selectedLine, fixOptionId: selectedFix };
      default:
        return null;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (submittedRef.current) return;

    const answer = buildCurrentAnswer();
    const res = evaluateChallengeAnswer(challenge, answer);
    setEvaluation(res);
    if (res.validSubmission) {
      submittedRef.current = true;

      onAttemptRecorded?.({
        challenge,
        learnerAnswer: answer,
        evaluation: res,
        hintsUsed: hintsRevealed,
      });
    }
  };

  const handleRetry = () => {
    submittedRef.current = false;
    setEvaluation(null);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white ${
        compact ? 'p-4 space-y-3.5' : 'p-5 space-y-4'
      }`}
    >
      {/* Meta Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B313A] light:border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-2 py-0.5 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-200 text-cyan-300 light:text-cyan-800 uppercase">
            {challenge.type}
          </span>
          <span
            className={`px-2 py-0.5 rounded border capitalize ${
              Object.hasOwn(DIFFICULTY_BADGE, challenge.difficulty)
                ? DIFFICULTY_BADGE[challenge.difficulty]
                : DIFFICULTY_BADGE.beginner
            }`}
          >
            {challenge.difficulty}
          </span>
          <span className="text-[#8B949E] light:text-slate-600">{challenge.algorithmId}</span>
        </div>
        <span className="text-[11px] font-mono text-[#8B949E] light:text-slate-500">
          Objective: {challenge.learningObjective}
        </span>
      </div>

      {/* Question */}
      <h3 className="text-sm sm:text-base font-semibold text-[#E6EDF3] light:text-slate-900 leading-snug">
        {challenge.question}
      </h3>

      {/* Debugging Code Viewer */}
      {isDebug && codeLines.length > 0 && (
        <div className="rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 overflow-x-auto">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#212830] light:border-slate-200 text-[11px] font-mono text-[#8B949E] light:text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Bug className="w-3.5 h-3.5 text-amber-400 light:text-amber-600" />
              C99 Snippet — Select the defective line
            </span>
            {selectedLine && (
              <span className="text-cyan-400 light:text-cyan-700 font-semibold">
                Selected Line {selectedLine}
              </span>
            )}
          </div>
          <div role="radiogroup" aria-label="Select defective C source line" className="divide-y divide-[#212830]/60 light:divide-slate-200/70">
            {codeLines.map((lineText, idx) => {
              const lineNum = idx + 1;
              const isSelected = selectedLine === lineNum;
              const isBuggyRevealed = evaluation?.validSubmission && challenge.validationRule?.buggyLine === lineNum;
              return (
                <button
                  key={lineNum}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={answerLocked}
                  onClick={() => {
                    if (!submittedRef.current) {
                      setSelectedLine(lineNum);
                    }
                  }}
                  className={`w-full text-left flex items-start gap-3 px-3 py-1.5 font-mono text-xs transition-colors ${
                    isBuggyRevealed
                      ? 'bg-emerald-500/15 text-emerald-200 light:text-emerald-900'
                      : isSelected
                        ? 'bg-cyan-500/15 text-cyan-200 light:text-cyan-900'
                        : 'text-[#E6EDF3] light:text-slate-800 hover:bg-[#212830] light:hover:bg-slate-100'
                  }`}
                >
                  <span className="w-6 shrink-0 text-right select-none text-[#8B949E] light:text-slate-500 tabular-nums">
                    {lineNum}
                  </span>
                  <code className="whitespace-pre">{lineText || ' '}</code>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Answer Input Controls */}
      {challenge.answerFormat === ANSWER_FORMATS.SINGLE_CHOICE && (
        <div className="space-y-2" role="radiogroup" aria-label="Answer options">
          {(challenge.options || []).map((opt) => {
            const active = singleChoice === opt.id;
            return (
              <label
                key={opt.id}
                className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs sm:text-sm cursor-pointer transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/10 text-[#E6EDF3] light:text-slate-900 font-medium'
                    : 'border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#C9D1D9] light:text-slate-700 hover:border-[#3D444D]'
                }`}
              >
                <input
                  type="radio"
                  name={`choice-${challenge.id}`}
                  value={opt.id}
                  checked={active}
                  disabled={answerLocked}
                  onChange={() => {
                    if (!submittedRef.current) {
                      setSingleChoice(opt.id);
                    }
                  }}
                  className="mt-0.5 accent-cyan-400"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      )}

      {challenge.answerFormat === ANSWER_FORMATS.LINE_AND_FIX && (
        <div className="space-y-2" role="radiogroup" aria-label="Select replacement fix">
          <div className="text-xs font-mono text-[#8B949E] light:text-slate-600">
            Select the fix for the defective line:
          </div>
          {(challenge.options || []).map((opt) => {
            const active = selectedFix === opt.id;
            return (
              <label
                key={opt.id}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs font-mono cursor-pointer transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/10 text-[#E6EDF3] light:text-slate-900 font-semibold'
                    : 'border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#C9D1D9] light:text-slate-700 hover:border-[#3D444D]'
                }`}
              >
                <input
                  type="radio"
                  name={`fix-${challenge.id}`}
                  value={opt.id}
                  checked={active}
                  disabled={answerLocked}
                  onChange={() => {
                    if (!submittedRef.current) {
                      setSelectedFix(opt.id);
                    }
                  }}
                  className="mt-0.5 accent-cyan-400"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      )}

      {challenge.answerFormat === ANSWER_FORMATS.MULTI_SELECT && (
        <div className="space-y-2" role="group" aria-label="Select all matching options">
          {(challenge.options || []).map((opt) => {
            const checked = multiChoice.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs sm:text-sm cursor-pointer transition-colors ${
                  checked
                    ? 'border-cyan-400 bg-cyan-500/10 text-[#E6EDF3] light:text-slate-900 font-medium'
                    : 'border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#C9D1D9] light:text-slate-700 hover:border-[#3D444D]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={answerLocked}
                  onChange={() => toggleMulti(opt.id)}
                  className="mt-0.5 accent-cyan-400"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      )}

      {challenge.answerFormat === ANSWER_FORMATS.TRUE_FALSE && (
        <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="True or False">
          {[
            { val: true, label: 'True' },
            { val: false, label: 'False' },
          ].map((item) => {
            const active = boolChoice === item.val;
            return (
              <button
                key={String(item.val)}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={answerLocked}
                onClick={() => {
                  if (!submittedRef.current) {
                    setBoolChoice(item.val);
                  }
                }}
                className={`px-4 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                    : 'border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {challenge.answerFormat === ANSWER_FORMATS.NUMERIC && (
        <div className="space-y-1">
          <label htmlFor={`num-${challenge.id}`} className="text-xs font-mono text-[#8B949E] light:text-slate-600">
            Numeric answer:
          </label>
          <input
            id={`num-${challenge.id}`}
            type="number"
            step="any"
            value={numericInput}
            disabled={answerLocked}
            onChange={(e) => {
              if (!submittedRef.current) {
                setNumericInput(e.target.value);
              }
            }}
            placeholder="Enter number..."
            className="w-full sm:w-56 px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-white text-sm font-mono text-[#E6EDF3] light:text-slate-900 focus:outline-none focus:border-cyan-400"
          />
        </div>
      )}

      {challenge.answerFormat === ANSWER_FORMATS.ORDERING && (
        <div className="space-y-2" aria-label="Reorder items from top to bottom">
          {orderingItems.map((id, idx) => {
            const opt = (challenge.options || []).find((o) => o.id === id);
            return (
              <div
                key={id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-xs sm:text-sm"
              >
                <span className="font-mono text-[#E6EDF3] light:text-slate-800">
                  {idx + 1}. {opt?.label || id}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${opt?.label || id} up`}
                    disabled={answerLocked || idx === 0}
                    onClick={() => moveOrderItem(idx, -1)}
                    className="p-1 rounded border border-[#30363D] light:border-slate-300 text-[#8B949E] disabled:opacity-30 hover:text-cyan-400"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${opt?.label || id} down`}
                    disabled={answerLocked || idx === orderingItems.length - 1}
                    onClick={() => moveOrderItem(idx, 1)}
                    className="p-1 rounded border border-[#30363D] light:border-slate-300 text-[#8B949E] disabled:opacity-30 hover:text-cyan-400"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Progressive Hints */}
      {revealedHints.length > 0 && (
        <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
          {revealedHints.map((h) => (
            <div key={h.level} className="text-xs text-[#E6EDF3] light:text-slate-800">
              <span className="font-mono font-semibold text-amber-300 light:text-amber-800">
                Hint {h.level} ({h.label}):{' '}
              </span>
              <span>{h.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={answerLocked}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#010409] font-semibold text-xs transition-colors"
          >
            Check Answer
          </button>

          {hintsRevealed < MAX_HINT_LEVEL && (
            <button
              type="button"
              disabled={answerLocked}
              onClick={() => {
                if (!submittedRef.current) {
                  setHintsRevealed(
                    c => revealNextHintCount(c, challenge)
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#212830] light:bg-slate-100 text-xs font-medium text-amber-300 light:text-amber-800 hover:border-amber-400/50 transition-colors"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Hint ({hintsRevealed}/{MAX_HINT_LEVEL})</span>
            </button>
          )}

          {evaluation && !evaluation.isCorrect && (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 text-xs font-medium text-[#C9D1D9] light:text-slate-700 hover:text-cyan-400"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 text-xs text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3]"
            >
              Skip
            </button>
          )}
          {showNextButton && onNext && (
            <button
              type="button"
              onClick={onNext}
              className="px-3.5 py-2 rounded-lg bg-[#212830] light:bg-slate-900 border border-[#3D444D] text-xs font-semibold text-[#E6EDF3] light:text-white hover:border-cyan-400"
            >
              Next Challenge
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {evaluation && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-lg border p-3.5 space-y-2 text-xs ${
            !evaluation.validSubmission
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 light:text-amber-900'
              : evaluation.isCorrect
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 light:text-emerald-900'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200 light:text-rose-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              {!evaluation.validSubmission ? (
                <HelpCircle className="w-4 h-4 shrink-0" />
              ) : evaluation.isCorrect ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{evaluation.feedback}</span>
            </span>
            {evaluation.validSubmission && evaluation.isCorrect && (
              <span className="font-mono text-[11px] opacity-90">
                {hintsRevealed === 0 ? 'Solved independently' : `Solved with ${hintsRevealed} hint(s)`}
              </span>
            )}
          </div>

          {evaluation.validSubmission && (
            <>
              {isDebug && challenge.correctedLine && (
                <div className="rounded bg-[#010409]/60 light:bg-white/80 p-2 font-mono text-[11px] space-y-1">
                  <div className="text-emerald-300 light:text-emerald-800">
                    Corrected line {challenge.validationRule?.buggyLine}: {challenge.correctedLine}
                  </div>
                  {challenge.expectedBehavior && (
                    <div className="text-[#8B949E] light:text-slate-600">
                      Expected behavior: {challenge.expectedBehavior}
                    </div>
                  )}
                </div>
              )}
              <p className="text-[#C9D1D9] light:text-slate-700 leading-relaxed">
                {challenge.explanation}
              </p>
            </>
          )}
        </div>
      )}
    </form>
  );
}
