import { Split, ArrowRightLeft, Target, CheckCircle2, HelpCircle } from 'lucide-react';

/**
 * Reusable Partition Information Panel for in-place partition sorting algorithms
 * (Quick Sort Lomuto, and extensible for future Hoare partitioning).
 * Clearly communicates O(1) auxiliary partition storage, pivot identity, pointers i/j,
 * comparison evaluation, swap/self-swap operands, and live partition invariants.
 */
export function PartitionInfoPanel({ partition = null }) {
  if (!partition) return null;

  const {
    scheme = 'lomuto',
    low,
    high,
    i,
    j,
    pivotValue,
    pivotTag = '',
    pivotOriginIndex,
    pivotCurrentIndex,
    partitionIndex,
    stage = 'idle',
    order = 'asc',
    comparison,
    activeSwap,
    finalizedPivotIndices = [],
    invariantNote = '',
  } = partition;

  const hasActiveRange = low !== null && low !== undefined && high !== null && high !== undefined;
  const satisfiedText = order === 'desc' ? '≥ pivot' : '≤ pivot';
  const unsatisfiedText = order === 'desc' ? '< pivot' : '> pivot';

  const getStageBadge = (st) => {
    switch (st) {
      case 'pivot-select':
        return { label: 'Pivot Selected', cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' };
      case 'init-pointers':
        return { label: 'Init Pointers', cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' };
      case 'compare':
        return { label: 'Comparing', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
      case 'advance-i':
        return { label: 'Advance i', cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' };
      case 'swap':
        return {
          label: activeSwap?.isSelfSwap ? 'Self-Swap (i == j)' : 'Swapping',
          cls: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
        };
      case 'final-pivot-swap':
        return { label: 'Final Pivot Placement', cls: 'bg-pink-500/15 text-pink-300 border-pink-500/30' };
      case 'partition-return':
        return { label: 'Partition Returned', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
      case 'base-case':
        return { label: 'Base Case', cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' };
      case 'left-branch':
        return { label: 'Recurse Left', cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' };
      case 'right-branch':
        return { label: 'Recurse Right', cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' };
      case 'complete':
        return { label: 'Complete', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
      default:
        return { label: st === 'entry' ? 'Entering' : 'Idle', cls: 'bg-[#1C2128] text-[#8B949E] border-[#30363D]' };
    }
  };

  const badge = getStageBadge(stage);
  const schemeTitle = scheme === 'hoare' ? 'Hoare Partition State' : 'Lomuto Partition State';

  return (
    <div
      data-testid="partition-info-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3.5 shadow-xs space-y-3"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D]/60 pb-2">
        <div className="flex items-center space-x-2">
          <Split className="w-4 h-4 text-purple-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {schemeTitle}
          </h3>
          <span
            data-testid="partition-stage-badge"
            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${badge.cls}`}
          >
            {badge.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
            O(1) Aux Partition Space
          </span>
          {hasActiveRange && (
            <span
              data-testid="partition-bounds-badge"
              className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
            >
              [{low}..{high}]
            </span>
          )}
        </div>
      </div>

      {/* Active Partition Telemetry */}
      {hasActiveRange ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          {/* Pivot */}
          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-0.5">
            <div className="text-[10px] font-sans text-[#8B949E] flex items-center justify-between">
              <span>Pivot (Last Elem)</span>
              <Target className="w-3 h-3 text-purple-400" />
            </div>
            <div className="font-bold text-purple-300" data-testid="partition-pivot-value">
              {pivotValue !== null && pivotValue !== undefined ? `${pivotValue}${pivotTag}` : '—'}
            </div>
            <div className="text-[10px] text-[#8B949E]">
              {pivotOriginIndex !== null && pivotOriginIndex !== undefined
                ? `orig [${pivotOriginIndex}] → cur [${pivotCurrentIndex}]`
                : 'Selecting...'}
            </div>
          </div>

          {/* Pointer i */}
          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-0.5">
            <div className="text-[10px] font-sans text-[#8B949E]">Boundary Pointer i</div>
            <div className="font-bold text-cyan-300" data-testid="partition-pointer-i">
              {i !== null && i !== undefined ? `i = ${i}` : '—'}
            </div>
            <div className="text-[10px] text-[#8B949E]">
              {i !== null && i !== undefined
                ? i < low
                  ? `[${low}..${i}] empty`
                  : `[${low}..${i}] (${satisfiedText})`
                : 'Not initialized'}
            </div>
          </div>

          {/* Pointer j */}
          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-0.5">
            <div className="text-[10px] font-sans text-[#8B949E]">Scan Pointer j</div>
            <div className="font-bold text-amber-300" data-testid="partition-pointer-j">
              {j !== null && j !== undefined ? `j = ${j}` : '—'}
            </div>
            <div className="text-[10px] text-[#8B949E]">
              {j !== null && j !== undefined
                ? j >= high
                  ? 'Scan complete'
                  : `Scanning [${j}..${high - 1}]`
                : 'Not started'}
            </div>
          </div>

          {/* Partition Index pi */}
          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-0.5">
            <div className="text-[10px] font-sans text-[#8B949E] flex items-center justify-between">
              <span>Returned Index (pi)</span>
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            </div>
            <div className="font-bold text-emerald-300" data-testid="partition-return-pi">
              {partitionIndex !== null && partitionIndex !== undefined ? `pi = ${partitionIndex}` : 'Pending'}
            </div>
            <div className="text-[10px] text-[#8B949E]">
              {partitionIndex !== null && partitionIndex !== undefined
                ? `Finalized pivots: ${finalizedPivotIndices.length}`
                : 'Returned as i + 1'}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-xs text-[#8B949E] font-mono bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] rounded-lg px-3 py-2 flex items-center justify-between">
          <span>
            {stage === 'complete'
              ? `All partitions resolved in-place (${finalizedPivotIndices.length} pivots placed, 0 auxiliary array allocations).`
              : 'Waiting to enter partition(arr, low, high).'}
          </span>
          {finalizedPivotIndices.length > 0 && (
            <span className="text-emerald-400">
              Pivots: [{finalizedPivotIndices.join(', ')}]
            </span>
          )}
        </div>
      )}

      {/* Comparison & Swap Operand Banner */}
      {(comparison || activeSwap) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-xs font-mono">
          {comparison && (
            <div data-testid="partition-comparison-detail" className="flex items-center space-x-2">
              <HelpCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                arr[{comparison.index}] ({comparison.value}
                {comparison.tag}) {comparison.operator} {pivotValue}
                {pivotTag}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                  comparison.satisfied
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-500/15 text-[#8B949E] border-[#30363D]'
                }`}
              >
                {comparison.satisfied ? 'TRUE → i++ & swap' : `FALSE → ${unsatisfiedText}`}
              </span>
            </div>
          )}

          {activeSwap && (
            <div data-testid="partition-swap-detail" className="flex items-center space-x-2">
              <ArrowRightLeft className="w-3.5 h-3.5 text-pink-400 shrink-0" />
              {activeSwap.isSelfSwap ? (
                <span className="text-pink-300">
                  Self-Swap: swap(&amp;arr[{activeSwap.leftIndex}], &amp;arr[{activeSwap.rightIndex}]) — i == j (no
                  movement, 2 reads / 2 writes)
                </span>
              ) : (
                <span className="text-pink-300">
                  Swap: arr[{activeSwap.leftIndex}] ({activeSwap.leftValue}) ⇄ arr[{activeSwap.rightIndex}] (
                  {activeSwap.rightValue})
                  {activeSwap.isFinalPlacement ? ' — Final Pivot Placement' : ''}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Synchronized Invariant Strip & Explanation */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
          <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
            [low..i]: {satisfiedText}
          </span>
          <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
            [i+1..j-1]: {unsatisfiedText}
          </span>
          <span className="px-2 py-0.5 rounded bg-[#1C2128] border border-[#30363D] text-[#8B949E]">
            [j..high-1]: Unprocessed
          </span>
          <span className="px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-purple-300">
            [high]: Pivot
          </span>
        </div>
        {invariantNote && (
          <p data-testid="partition-invariant-note" className="text-[11px] text-[#8B949E] leading-relaxed">
            {invariantNote}
          </p>
        )}
      </div>
    </div>
  );
}
