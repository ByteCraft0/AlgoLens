/**
 * @file ExecutionProfilerPanel.jsx
 * Interactive operation-count-based execution profiler & flame graph visualization.
 * Block width strictly reflects measured simulated operation cost (inclusiveCost / totalCost).
 */

import { useState } from 'react';

export function ExecutionProfilerPanel({ profilerSnapshot }) {
  const [selectedBlock, setSelectedBlock] = useState(null);

  if (!profilerSnapshot) {
    return (
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 text-xs text-[#8B949E] light:text-slate-600">
        Execution profiling is unavailable for this algorithm.
      </div>
    );
  }

  const { totalCost = 0, maxDepth = 0, blocks = [], functionSummary = [] } = profilerSnapshot;
  const maxRenderDepth = Math.min(maxDepth, 12);
  const rows = [];
  for (let d = 0; d <= maxRenderDepth; d += 1) {
    rows.push({
      depth: d,
      items: blocks.filter((b) => b.depth === d && b.widthPct > 0),
    });
  }

  const activeBlock = selectedBlock || blocks[0] || null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-4 py-3">
        <div>
          <h3 className="text-xs font-bold text-[#E6EDF3] light:text-slate-900">
            Operation-Count Flame Graph (Deterministic Simulation)
          </h3>
          <p className="text-[11px] text-[#8B949E] light:text-slate-600">
            Horizontal widths reflect simulated operation counts (reads, writes, frame steps), not nanosecond wall-clock hardware timers.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono">
          <span>
            Total Cost: <strong className="text-cyan-400 light:text-cyan-700">{totalCost} ops</strong>
          </span>
          <span>
            Max Depth: <strong className="text-indigo-400 light:text-indigo-700">{maxDepth}</strong>
          </span>
        </div>
      </div>

      {/* Flame Graph */}
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3 space-y-1.5 overflow-x-auto">
        {rows.map((row) => (
          <div key={row.depth} className="relative h-7 w-full rounded bg-[#161B22]/60 light:bg-slate-200/50">
            {row.items.map((block) => {
              const isSelected = activeBlock?.id === block.id;
              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => setSelectedBlock(block)}
                  title={`${block.name} — Inclusive: ${block.inclusiveCost} ops (${block.widthPct}%), Exclusive: ${block.exclusiveCost} ops`}
                  style={{
                    left: `${block.leftPct}%`,
                    width: `${Math.max(block.widthPct, 1.5)}%`,
                  }}
                  className={`absolute top-0 bottom-0 px-1.5 text-left text-[11px] font-mono truncate rounded border transition-colors ${
                    isSelected
                      ? 'bg-cyan-500/30 border-cyan-400 text-[#E6EDF3] light:text-slate-900 z-10'
                      : 'bg-amber-500/20 border-amber-500/40 text-amber-200 light:bg-amber-100 light:text-amber-900 hover:bg-amber-500/30'
                  }`}
                >
                  {block.widthPct >= 6 ? block.name : ''}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Selected Block Inspector + Function Cost Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {activeBlock && (
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-2 text-xs font-mono">
            <div className="text-[11px] uppercase text-[#8B949E] light:text-slate-600">
              Selected Call Frame Region
            </div>
            <div className="text-sm font-bold text-cyan-400 light:text-cyan-700">{activeBlock.name}</div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>Inclusive cost: <strong>{activeBlock.inclusiveCost} ops ({activeBlock.widthPct}%)</strong></div>
              <div>Exclusive cost: <strong>{activeBlock.exclusiveCost} ops</strong></div>
              <div>Call depth: <strong>{activeBlock.depth}</strong></div>
              <div>Cost window: <strong>[{activeBlock.startCost}..{activeBlock.endCost}]</strong></div>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-2 text-xs font-mono overflow-x-auto">
          <div className="text-[11px] uppercase text-[#8B949E] light:text-slate-600">
            Function Cost Summary
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#30363D] light:border-slate-200 text-[11px] text-[#8B949E] light:text-slate-600">
                <th className="py-1 pr-2">Function</th>
                <th className="py-1 pr-2">Calls</th>
                <th className="py-1 pr-2">Inclusive</th>
                <th className="py-1">Exclusive</th>
              </tr>
            </thead>
            <tbody>
              {functionSummary.slice(0, 10).map((fn) => (
                <tr key={fn.functionName} className="border-b border-[#30363D]/40 light:border-slate-100 text-[11px]">
                  <td className="py-1 pr-2 font-semibold">{fn.functionName}()</td>
                  <td className="py-1 pr-2">{fn.calls}</td>
                  <td className="py-1 pr-2">{fn.inclusiveCost}</td>
                  <td className="py-1">{fn.exclusiveCost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
