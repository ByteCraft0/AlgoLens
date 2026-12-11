import { useMemo, useState } from 'react';
import { Activity, BarChart3 } from 'lucide-react';
import {
  computeExactOperationComparison,
  computeGrowthComparisonSeries,
} from '../../learning/complexityEngine.js';

export function ComplexityExplorerWidget() {
  const [inputN, setInputN] = useState(64);

  const growthSeries = useMemo(() => computeGrowthComparisonSeries(inputN), [inputN]);
  const exactOps = useMemo(() => computeExactOperationComparison(inputN), [inputN]);

  const maxLogVal = useMemo(() => {
    const logs = growthSeries.map((g) => Math.log10(Math.max(1, g.theoreticalValue)));
    return Math.max(1, ...logs);
  }, [growthSeries]);

  return (
    <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#2B313A] light:border-slate-200 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-purple-400 light:text-purple-700">
            <BarChart3 className="w-4 h-4" />
            <span>Theoretical Growth vs Exact Operation Counts</span>
          </div>
          <h3 className="text-base font-bold text-[#E6EDF3] light:text-slate-900 mt-0.5">
            Input-Size Scaling Explorer (n = {inputN})
          </h3>
        </div>

        <label className="flex items-center gap-3 text-xs font-mono text-[#8B949E] light:text-slate-600">
          <span>n:</span>
          <input
            type="range"
            min={4}
            max={1024}
            step={4}
            value={inputN}
            onChange={(e) => setInputN(Number(e.target.value))}
            aria-label="Input size n"
            className="w-36 accent-cyan-400"
          />
          <span className="w-12 text-right font-semibold text-[#E6EDF3] light:text-slate-900 tabular-nums">
            {inputN}
          </span>
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Theoretical Asymptotic Growth (log-scaled bars for visual comparability) */}
        <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3.5 space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Theoretical Growth Functions (log₁₀ scale)
          </div>
          <div className="space-y-2">
            {growthSeries.map((g) => {
              const pct = Math.min(100, (Math.log10(Math.max(1, g.theoreticalValue)) / maxLogVal) * 100);
              return (
                <div key={g.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#E6EDF3] light:text-slate-800">{g.label}</span>
                    <span className="text-[#8B949E] light:text-slate-600 tabular-nums">
                      {g.capped ? `> 2²⁵ (capped)` : g.theoreticalValue.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#212830] light:bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${Math.max(4, pct)}%`, backgroundColor: g.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Exact Operation Count Models */}
        <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            <span>Exact Worst-Case Operation Models</span>
            <Activity className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
          </div>
          <div className="divide-y divide-[#212830] light:divide-slate-200">
            {exactOps.map((row) => (
              <div key={row.algorithmId} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#E6EDF3] light:text-slate-900 truncate">
                    {row.name}{' '}
                    <span className="font-mono text-[11px] text-cyan-400 light:text-cyan-700">
                      {row.bigO}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#8B949E] light:text-slate-600 truncate">
                    {row.formulaLabel}
                  </div>
                </div>
                <div className="font-mono font-bold text-[#E6EDF3] light:text-slate-900 tabular-nums shrink-0">
                  {row.exactOperations.toLocaleString()} ops
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#8B949E] light:text-slate-600 leading-relaxed">
            Note: Algorithms sharing a Big-O class (such as Binary vs Ternary Search, or Bubble vs Selection Sort) differ in exact operation counts and constant factors, and neither is identical to wall-clock execution time.
          </p>
        </div>
      </div>
    </div>
  );
}
