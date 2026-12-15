import { CheckCircle2, RotateCcw, Sparkles, Trophy } from 'lucide-react';

/**
 * Code Victory celebration badge & localized sparkle indicator for Developer Studio.
 * Differentiates:
 * - 'execution': "Run successful" (output produced without runtime failure)
 * - 'compile_execute': "Compiled & executed"
 * - 'tests_passed': "All tests passed" with actual passed/total count + localized sparkles
 * - 'error_recovery': "Back on track" (failed run followed by successful run)
 */
export function RunSuccessCelebration({
  celebration = null,
  enabled = true,
  reducedMotion = false,
  intensity = 'balanced',
}) {
  if (!enabled || !celebration) return null;

  const level = celebration.level || 'execution';
  const isTestsPassed = level === 'tests_passed';
  const isCompiled = level === 'compile_execute';
  const isErrorRecovery = level === 'error_recovery';

  const label = isTestsPassed
    ? 'All tests passed'
    : isErrorRecovery
      ? 'Back on track'
      : isCompiled
        ? 'Compiled & executed'
        : 'Run successful';

  const showSparkles = !reducedMotion && intensity !== 'minimal' && (isTestsPassed || intensity === 'expressive');

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="run-success-celebration"
      data-celebration-level={level}
      data-celebration-intensity={intensity}
      className={[
        'relative inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold select-none transition-all',
        isTestsPassed
          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200 light:text-emerald-900 shadow-[0_0_16px_rgba(52,211,153,0.32)]'
          : isErrorRecovery
            ? 'border-sky-400/60 bg-sky-500/20 text-sky-200 light:text-sky-900 shadow-[0_0_12px_rgba(56,189,248,0.22)]'
            : isCompiled
              ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-300 light:text-emerald-800 shadow-[0_0_10px_rgba(52,211,153,0.18)]'
              : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 light:text-emerald-800',
        reducedMotion ? '' : 'algolens-fade-up',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isTestsPassed ? (
        <Trophy className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-700 shrink-0" />
      ) : isErrorRecovery ? (
        <RotateCcw className="w-3.5 h-3.5 text-sky-400 light:text-sky-700 shrink-0" />
      ) : (
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-700 shrink-0" />
      )}
      <span>{label}</span>
      {celebration.detail && (
        <span className="font-mono text-[10px] opacity-90 hidden sm:inline">
          · {celebration.detail}
        </span>
      )}
      {celebration.isDemo && (
        <span className="font-mono text-[9px] uppercase tracking-wider px-1 rounded bg-white/10 text-amber-300 light:text-amber-800">
          Demo
        </span>
      )}
      {showSparkles && (
        <Sparkles className="w-3 h-3 text-amber-300 light:text-amber-600 shrink-0 animate-pulse" />
      )}
    </div>
  );
}
