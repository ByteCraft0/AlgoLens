import { Layers } from 'lucide-react';

/**
 * CompactionVisualizer
 * Shows either logical prefix compaction boundary [0..k-1] vs stale tail [k..n-1]
 * OR right-to-left output build buffer (Squares of a Sorted Array).
 */
export function CompactionVisualizer({ state = [], twoPointerMeta = null }) {
  const mode = twoPointerMeta?.compactionMode || 'logical-prefix';
  const k = typeof twoPointerMeta?.logicalLength === 'number' ? twoPointerMeta.logicalLength : 0;
  const outputArray = Array.isArray(twoPointerMeta?.outputArray)
    ? twoPointerMeta.outputArray
    : null;
  const outputWriteIndex = twoPointerMeta?.outputWriteIndex;

  if (mode === 'output-build' && outputArray) {
    return (
      <div
        data-testid="compaction-visualizer"
        className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2 font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            <Layers className="w-4 h-4 text-purple-400" />
            <span>Right-to-Left Output Buffer (Squares)</span>
          </div>
          {outputWriteIndex !== null && outputWriteIndex !== undefined && (
            <span className="font-mono text-[11px] text-purple-300">
              writePos = {outputWriteIndex}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {outputArray.map((val, idx) => {
            const filled = val !== null && val !== undefined;
            const isTarget = idx === outputWriteIndex;
            return (
              <div key={idx} className="flex flex-col items-center">
                <div
                  className={`min-w-[44px] h-10 px-2 rounded-md border font-mono text-xs font-bold flex items-center justify-center ${
                    isTarget
                      ? 'bg-purple-500/25 border-purple-400 text-purple-200 ring-1 ring-purple-400/50'
                      : filled
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-[#0D1117] border-[#30363D]/60 text-[#8B949E]'
                  }`}
                >
                  {filled ? val : '·'}
                </div>
                <span className="text-[9px] font-mono text-[#8B949E]">[{idx}]</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const arr = Array.isArray(state) ? state : [];
  const activePrefix = arr.slice(0, k);
  const discardedTail = arr.slice(k);

  return (
    <div
      data-testid="compaction-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          <Layers className="w-4 h-4 text-emerald-400" />
          <span>Compaction Boundary Partition</span>
        </div>
        <span className="font-mono text-[11px] text-emerald-300">
          Logical Length k = {k} / {arr.length}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
        <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
          <div className="text-[10px] uppercase tracking-wider text-emerald-300 mb-1">
            Retained Prefix [0..{Math.max(-1, k - 1)}]
          </div>
          <div className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] break-words">
            [{activePrefix.join(', ')}]
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D] opacity-75">
          <div className="text-[10px] uppercase tracking-wider text-[#8B949E] mb-1">
            {mode === 'move-zeroes'
              ? `Trailing Zero Region [${k}..${Math.max(k - 1, arr.length - 1)}]`
              : `Discarded Tail [${k}..${Math.max(k - 1, arr.length - 1)}]`}
          </div>
          <div className="text-[#8B949E] break-words">[{discardedTail.join(', ')}]</div>
        </div>
      </div>
    </div>
  );
}
