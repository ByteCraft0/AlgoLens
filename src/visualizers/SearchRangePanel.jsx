import { SlidersHorizontal } from 'lucide-react';

/**
 * SearchRangePanel
 * Displays Low, High, Mid (or Mid1/Mid2), Active Interval, Remaining Elements, and Eliminated Elements.
 */
export function SearchRangePanel({ searchMeta = null, arrayLength = 0 }) {
  if (!searchMeta) return null;

  const { low, high, mid, mid1, mid2, target, halfOpen, eliminatedIndices } = searchMeta;
  const eliminatedCount = Array.isArray(eliminatedIndices) ? eliminatedIndices.length : 0;

  let activeIntervalStr = '—';
  let remainingCount = 0;
  if (typeof low === 'number' && typeof high === 'number') {
    if (halfOpen) {
      activeIntervalStr = `[${low}, ${high})`;
      remainingCount = Math.max(0, Math.min(arrayLength, high) - Math.max(0, low));
    } else if (low <= high && low >= 0 && high < arrayLength) {
      activeIntervalStr = `[${low}..${high}]`;
      remainingCount = high - low + 1;
    } else {
      activeIntervalStr = 'Empty';
      remainingCount = 0;
    }
  }

  return (
    <div
      data-testid="search-range-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3.5 shadow-xs space-y-2.5"
    >
      <div className="flex items-center justify-between border-b border-[#30363D]/40 pb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
          <SlidersHorizontal className="w-4 h-4 text-blue-400" />
          <span>Active Search Range</span>
        </h3>
        {target !== undefined && (
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            Target: {target}
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs font-mono tabular-nums">
        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">Low</div>
          <div className="font-bold text-blue-400">{typeof low === 'number' ? low : '—'}</div>
        </div>
        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">High</div>
          <div className="font-bold text-blue-400">{typeof high === 'number' ? high : '—'}</div>
        </div>
        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">
            {typeof mid1 === 'number' && typeof mid2 === 'number' ? 'Mid1 / Mid2' : 'Mid / Probe'}
          </div>
          <div className="font-bold text-amber-400">
            {typeof mid1 === 'number' && typeof mid2 === 'number'
              ? `${mid1} / ${mid2}`
              : typeof mid === 'number'
                ? mid
                : '—'}
          </div>
        </div>
        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">Interval</div>
          <div className="font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {activeIntervalStr}
          </div>
        </div>
        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">Remaining</div>
          <div className="font-bold text-cyan-400">{remainingCount}</div>
        </div>
        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">Eliminated</div>
          <div className="font-bold text-[#8B949E]">{eliminatedCount}</div>
        </div>
      </div>

      {/* Animated Search Boundary Contraction Bar */}
      {arrayLength > 0 && typeof low === 'number' && typeof high === 'number' && (
        <div className="space-y-1">
          <div className="relative h-2.5 rounded-full bg-[#0D1117] light:bg-slate-200 border border-[#30363D] light:border-slate-300 overflow-hidden">
            {remainingCount > 0 && (
              <div
                className="absolute top-0 bottom-0 rounded-full bg-sky-500/45 border border-sky-400 transition-all duration-200 ease-[var(--ease-instrument)]"
                style={{
                  left: `${(Math.max(0, low) / arrayLength) * 100}%`,
                  width: `${(remainingCount / arrayLength) * 100}%`,
                }}
              />
            )}
            {typeof mid === 'number' && mid >= 0 && mid < arrayLength && (
              <div
                className="absolute top-0 bottom-0 w-1 bg-amber-400 transition-all duration-200"
                style={{ left: `${((mid + 0.5) / arrayLength) * 100}%` }}
              />
            )}
          </div>
          <div className="flex justify-between text-[10px] font-mono tabular-nums text-[#8B949E]">
            <span>0</span>
            <span>Active Search Span ({remainingCount}/{arrayLength})</span>
            <span>{arrayLength - 1}</span>
          </div>
        </div>
      )}
    </div>
  );
}
