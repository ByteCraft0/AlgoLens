/**
 * @file VirtualMemoryInspector.jsx
 * Interactive virtual memory inspector supporting Grid View and Table View,
 * hexadecimal/decimal value formatting, region labels, and read/write/release indicators.
 */

import { useState } from 'react';
import { formatHexAddress, formatValueDisplay } from '../../hardware/memoryEvents.js';

function getCellTone(cell, released) {
  if (released) {
    return 'border-rose-500/35 bg-rose-500/10 text-rose-300 light:text-rose-700 opacity-75';
  }
  if (cell.isWritten) {
    return 'border-amber-400 bg-amber-400/15 text-amber-200 light:bg-amber-50 light:text-amber-900 ring-1 ring-amber-400/50';
  }
  if (cell.isRead) {
    return 'border-cyan-400 bg-cyan-500/15 text-cyan-200 light:bg-cyan-50 light:text-cyan-900 ring-1 ring-cyan-400/50';
  }
  return 'border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-[#E6EDF3] light:text-slate-900';
}

function getStateTag(cell, released) {
  if (released) return 'FREED';
  if (cell.isWritten && cell.isRead) return 'R/W';
  if (cell.isWritten) return 'WRITE';
  if (cell.isRead) return 'READ';
  return 'IDLE';
}

export function VirtualMemoryInspector({ memorySnapshot }) {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [valueFormat, setValueFormat] = useState('dec'); // 'dec' | 'hex'

  if (!memorySnapshot) {
    return (
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 text-xs text-[#8B949E] light:text-slate-600">
        Memory instrumentation is not available for this step.
      </div>
    );
  }

  const { blocks = [], freeHeapRegions = [], diagnostics = [] } = memorySnapshot;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-4 py-3">
        <div className="space-y-0.5">
          <h3 className="text-xs font-bold text-[#E6EDF3] light:text-slate-900">
            Simulated Virtual Address Space (C-like Educational Model)
          </h3>
          <p className="text-[11px] text-[#8B949E] light:text-slate-600">
            Addresses (DATA 0x1000+, HEAP 0x2000+, STACK 0x7000+) are deterministic educational simulations, not real OS/browser RAM addresses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Display format" className="inline-flex rounded-lg border border-[#30363D] light:border-slate-300 p-0.5 bg-[#0D1117] light:bg-slate-100">
            {['dec', 'hex'].map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setValueFormat(fmt)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono uppercase ${
                  valueFormat === fmt
                    ? 'bg-[#212830] light:bg-white text-cyan-300 light:text-cyan-700 font-semibold'
                    : 'text-[#8B949E] light:text-slate-600'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Memory view mode" className="inline-flex rounded-lg border border-[#30363D] light:border-slate-300 p-0.5 bg-[#0D1117] light:bg-slate-100">
            {[
              { id: 'grid', label: 'Grid' },
              { id: 'table', label: 'Table' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                  viewMode === m.id
                    ? 'bg-[#212830] light:bg-white text-cyan-300 light:text-cyan-700 font-semibold'
                    : 'text-[#8B949E] light:text-slate-600'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legend (non-color + color) */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#8B949E] light:text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded border border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-700">READ</span>
          <span>Read access</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded border border-amber-400 bg-amber-400/15 text-amber-300 light:text-amber-700">WRITE</span>
          <span>Write / mutation</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded border border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700">FREED</span>
          <span>Released block</span>
        </span>
      </div>

      {/* Diagnostics if any */}
      {diagnostics.length > 0 && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 space-y-1 text-xs text-rose-300 light:text-rose-700">
          <div className="font-semibold">Controlled Memory Diagnostics</div>
          {diagnostics.map((d) => (
            <div key={d.seq} className="font-mono text-[11px]">
              [{d.kind}] {d.message}
            </div>
          ))}
        </div>
      )}

      {/* Allocated / Released Blocks */}
      {blocks.length === 0 ? (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 text-xs text-[#8B949E] light:text-slate-600">
          No simulated memory blocks allocated yet at this step.
        </div>
      ) : (
        <div className="space-y-3">
          {blocks.map((block) => {
            const visibleCells = block.cells.slice(0, 48);
            const truncatedCount = block.cells.length - visibleCells.length;
            return (
              <div
                key={block.id}
                className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D]/70 light:border-slate-200 pb-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 text-cyan-400 light:text-cyan-700">
                      {block.region}
                    </span>
                    <span className="font-mono font-bold text-[#E6EDF3] light:text-slate-900">
                      {block.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#8B949E] light:text-slate-600">
                      {block.hexAddress}–{formatHexAddress(block.endAddress)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#8B949E] light:text-slate-600">
                    <span>{block.sizeBytes} B total</span>
                    <span>•</span>
                    <span>{block.elementSize} B/elem</span>
                    <span>•</span>
                    <span className={block.released ? 'text-rose-400 light:text-rose-700 font-semibold' : 'text-emerald-400 light:text-emerald-700 font-semibold'}>
                      {block.released ? 'RELEASED' : 'ACTIVE'}
                    </span>
                  </div>
                </div>

                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10 xl:grid-cols-12 gap-2">
                    {visibleCells.map((cell) => {
                      const tag = getStateTag(cell, block.released);
                      return (
                        <div
                          key={cell.address}
                          className={`rounded-lg border p-2 flex flex-col gap-0.5 font-mono transition-colors ${getCellTone(cell, block.released)}`}
                        >
                          <div className="flex items-center justify-between text-[10px] opacity-80">
                            <span>[{cell.index}]</span>
                            <span>{tag}</span>
                          </div>
                          <div className="text-xs font-bold truncate">
                            {formatValueDisplay(cell.value, valueFormat)}
                          </div>
                          <div className="text-[10px] opacity-75 truncate">{cell.hexAddress}</div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs font-mono">
                      <thead>
                        <tr className="border-b border-[#30363D] light:border-slate-200 text-[11px] text-[#8B949E] light:text-slate-600">
                          <th className="py-1.5 pr-3">Address</th>
                          <th className="py-1.5 pr-3">Index</th>
                          <th className="py-1.5 pr-3">Value ({valueFormat.toUpperCase()})</th>
                          <th className="py-1.5 pr-3">Size</th>
                          <th className="py-1.5">State</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleCells.map((cell) => (
                          <tr
                            key={cell.address}
                            className="border-b border-[#30363D]/40 light:border-slate-100 text-[#E6EDF3] light:text-slate-900"
                          >
                            <td className="py-1.5 pr-3">{cell.hexAddress}</td>
                            <td className="py-1.5 pr-3">{block.label}[{cell.index}]</td>
                            <td className="py-1.5 pr-3 font-semibold">{formatValueDisplay(cell.value, valueFormat)}</td>
                            <td className="py-1.5 pr-3">{cell.sizeBytes} B</td>
                            <td className="py-1.5">{getStateTag(cell, block.released)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {truncatedCount > 0 && (
                  <p className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
                    Showing first 48 cells ({truncatedCount} additional cells bounded for responsiveness).
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Free Heap Regions */}
      {freeHeapRegions.length > 0 && (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3.5 space-y-2">
          <div className="text-[11px] font-mono uppercase text-[#8B949E] light:text-slate-600">
            Reusable Free Heap Regions (Coalesced)
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-mono">
            {freeHeapRegions.map((r) => (
              <span
                key={r.address}
                className="px-2.5 py-1 rounded border border-dashed border-[#3D444D] light:border-slate-300 text-[#8B949E] light:text-slate-700"
              >
                {formatHexAddress(r.address)} ({r.sizeBytes} B free)
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
