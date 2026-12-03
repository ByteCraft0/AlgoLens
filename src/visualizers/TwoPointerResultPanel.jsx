import { CheckCircle2, Clock, XCircle } from 'lucide-react';

/**
 * TwoPointerResultPanel
 * Renders the normalized TwoPointerResult contract summary cleanly across all 14 algorithms.
 */
export function TwoPointerResultPanel({ twoPointerResult = null }) {
  if (!twoPointerResult) return null;

  const { status, summary, pairIndices, pairValues, maxArea, totalWater, logicalLength, count, partitionBoundary } =
    twoPointerResult;

  const isDoneSuccess = status === 'complete' || status === 'found';
  const isNotFound = status === 'not-found';

  return (
    <div
      data-testid="two-pointer-result-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-center space-x-2.5">
        {isDoneSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        ) : isNotFound ? (
          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
        ) : (
          <Clock className="w-4 h-4 text-amber-400 shrink-0" />
        )}
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8B949E]">
            Two-Pointer Output Contract
          </div>
          <div className="text-xs font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {summary || `Status: ${status}`}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
        {Array.isArray(pairIndices) && (
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
            Pair [{pairIndices[0]}, {pairIndices[1]}]{Array.isArray(pairValues) ? ` = (${pairValues[0]}, ${pairValues[1]})` : ''}
          </span>
        )}
        {maxArea !== undefined && (
          <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            Max Area: {maxArea}
          </span>
        )}
        {totalWater !== undefined && (
          <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            Total Water: {totalWater}
          </span>
        )}
        {logicalLength !== undefined && (
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
            k = {logicalLength}
          </span>
        )}
        {partitionBoundary !== undefined && (
          <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-purple-300">
            Boundary = {partitionBoundary}
          </span>
        )}
        {count !== undefined && (
          <span className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
            Count: {count}
          </span>
        )}
      </div>
    </div>
  );
}
