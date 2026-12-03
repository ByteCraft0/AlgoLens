import { ListChecks, ArrowRight } from 'lucide-react';

/**
 * CombinationResultsPanel
 * Displays Stage 1 (Preprocessing Sort) vs Stage 2 (Multi-Pointer Search) progress
 * along with discovered unique triplets or quadruplets.
 */
export function CombinationResultsPanel({ twoPointerMeta = null }) {
  const stageLabel = twoPointerMeta?.stageLabel || 'Multi-Pointer Search';
  const stage = twoPointerMeta?.stage || 'search';
  const target = twoPointerMeta?.target ?? 0;
  const currentSum = twoPointerMeta?.currentSum;
  const results = Array.isArray(twoPointerMeta?.results) ? twoPointerMeta.results : [];

  return (
    <div
      data-testid="combination-results-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D]/60 pb-2">
        <div className="flex items-center space-x-2 text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          <ListChecks className="w-4 h-4 text-purple-400" />
          <span>{stageLabel}</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span
            className={`px-2 py-0.5 rounded border ${
              stage === 'preprocessing'
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300'
            }`}
          >
            Target: {target}
          </span>
          {currentSum !== null && currentSum !== undefined && (
            <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              Current Sum: {currentSum}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#8B949E]">
          <span>Unique Tuple Matches ({results.length})</span>
          <span className="flex items-center gap-1 text-[10px]">
            Explicit Sort <ArrowRight className="w-3 h-3" /> Deduplicated Two-Pointer Scan
          </span>
        </div>
        <div className="flex flex-wrap gap-2 min-h-[34px] p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]">
          {results.length === 0 ? (
            <span className="text-xs font-mono text-[#8B949E] italic">
              No matching unique tuples recorded yet.
            </span>
          ) : (
            results.map((tuple, idx) => (
              <span
                key={idx}
                className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold"
              >
                [{tuple.join(', ')}]
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
