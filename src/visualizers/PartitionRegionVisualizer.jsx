import { Columns3 } from 'lucide-react';

/**
 * PartitionRegionVisualizer
 * Renders contiguous partition invariant zones for Dutch National Flag (3-way)
 * and Threshold Pivot Partition (< pivot vs >= pivot).
 */
export function PartitionRegionVisualizer({ state = [], twoPointerMeta = null }) {
  const arr = Array.isArray(state) ? state : [];
  const mode = twoPointerMeta?.partitionMode || 'threshold-pivot';

  const formatRange = (range) => {
    if (!Array.isArray(range) || range[0] > range[1]) return 'empty';
    return `[${range[0]}..${range[1]}] (${arr.slice(range[0], range[1] + 1).join(', ')})`;
  };

  if (mode === 'three-way') {
    const low = twoPointerMeta?.low ?? 0;
    const mid = twoPointerMeta?.mid ?? 0;
    const high = twoPointerMeta?.high ?? -1;
    return (
      <div
        data-testid="partition-region-visualizer"
        className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2 font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            <Columns3 className="w-4 h-4 text-rose-400" />
            <span>3-Way Region Invariants (0s / 1s / Unknown / 2s)</span>
          </div>
          <span className="font-mono text-[11px] text-[#8B949E]">
            low={low}, mid={mid}, high={high}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] font-mono">
          <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-300">
            <div className="text-[10px] uppercase font-bold mb-1">0s (Red Band)</div>
            <div>{formatRange(twoPointerMeta?.zeroRange)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-400/15 border border-slate-400/40 text-slate-200 dark:text-slate-200 light:text-slate-800">
            <div className="text-[10px] uppercase font-bold mb-1">1s (White Band)</div>
            <div>{formatRange(twoPointerMeta?.oneRange)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300">
            <div className="text-[10px] uppercase font-bold mb-1">Unclassified [mid..high]</div>
            <div>{formatRange(twoPointerMeta?.unknownRange)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-indigo-500/15 border border-indigo-500/35 text-indigo-300">
            <div className="text-[10px] uppercase font-bold mb-1">2s (Blue Band)</div>
            <div>{formatRange(twoPointerMeta?.twoRange)}</div>
          </div>
        </div>
      </div>
    );
  }

  const pivot = twoPointerMeta?.pivot ?? 0;
  const boundary = twoPointerMeta?.boundary ?? 0;
  const scan = twoPointerMeta?.scan ?? 0;

  return (
    <div
      data-testid="partition-region-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          <Columns3 className="w-4 h-4 text-emerald-400" />
          <span>Pivot Partition Regions (pivot = {pivot})</span>
        </div>
        <span className="font-mono text-[11px] text-[#8B949E]">
          boundary={boundary}, scan={scan}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
        <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
          <div className="text-[10px] uppercase font-bold mb-1">Strict &lt; {pivot}</div>
          <div>{formatRange(twoPointerMeta?.leftRange)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-indigo-500/15 border border-indigo-500/35 text-indigo-300">
          <div className="text-[10px] uppercase font-bold mb-1">&gt;= {pivot}</div>
          <div>{formatRange(twoPointerMeta?.rightRange)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-[#8B949E]">
          <div className="text-[10px] uppercase font-bold mb-1">Unscanned Tail</div>
          <div>{formatRange(twoPointerMeta?.unknownRange)}</div>
        </div>
      </div>
    </div>
  );
}
