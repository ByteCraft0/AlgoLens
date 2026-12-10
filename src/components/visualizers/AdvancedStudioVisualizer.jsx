/**
 * @file AdvancedStudioVisualizer.jsx
 * Shared Phase 06 Visualizer supporting Recursion Trees, Tower of Hanoi,
 * Backtracking Boards (N-Queens, Sudoku, Maze, Word Search), Greedy Views,
 * and DP Studio (1D/2D + Reconstruction) across dark and light themes.
 */

import { memo } from 'react';

const MAX_RENDERED_TREE_NODES = 80;

function getWindowedTreeNodes(treeNodes, activeNodeId) {
  if (!Array.isArray(treeNodes) || treeNodes.length <= MAX_RENDERED_TREE_NODES) {
    return { items: treeNodes || [], total: treeNodes?.length || 0, isWindowed: false };
  }
  const activeIdx = Math.max(
    0,
    treeNodes.findIndex((n) => n.id === activeNodeId)
  );
  const half = Math.floor(MAX_RENDERED_TREE_NODES / 2);
  let start = Math.max(0, activeIdx - half);
  let end = start + MAX_RENDERED_TREE_NODES;
  if (end > treeNodes.length) {
    end = treeNodes.length;
    start = Math.max(0, end - MAX_RENDERED_TREE_NODES);
  }
  return {
    items: treeNodes.slice(start, end),
    total: treeNodes.length,
    isWindowed: true,
    start,
    end,
  };
}

const AdvancedStudioVisualizer = memo(function AdvancedStudioVisualizer({ frame }) {
  const snap = frame?.snapshot;
  if (!snap || !snap.kind) {
    return (
      <div className="h-[340px] rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 flex items-center justify-center text-xs font-mono text-[#8B949E] light:text-slate-600">
        No execution frame available.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-4 space-y-4">
      {/* 1. Recursion Tree + Call Stack */}
      {snap.kind === 'recursion-tree' && (() => {
        const treeWindow = getWindowedTreeNodes(snap.treeNodes, snap.activeNodeId);
        return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-lg border border-[#21262D] light:border-slate-200 bg-[#161B22] light:bg-white p-3 max-h-[360px] overflow-auto">
            <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-2 uppercase flex items-center justify-between gap-2">
              <span>Recursive Call Tree ({treeWindow.total} calls)</span>
              {treeWindow.isWindowed && (
                <span className="text-[10px] text-cyan-400">
                  Showing {treeWindow.start + 1}–{treeWindow.end} of {treeWindow.total}
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {treeWindow.items.map((node) => {
                const isActive = node.id === snap.activeNodeId;
                return (
                  <div
                    key={node.id}
                    style={{ marginLeft: `${Math.min(node.depth * 18, 126)}px` }}
                    className={`flex items-center justify-between px-2.5 py-1 rounded border text-xs font-mono tabular-nums transition-all duration-200 ${
                      isActive
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200 light:text-amber-900 algolens-node-pulse'
                        : node.status === 'completed'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 light:text-emerald-800'
                        : 'border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#E6EDF3] light:text-slate-900'
                    }`}
                  >
                    <span>
                      {isActive ? '● ' : node.status === 'completed' ? '✓ ' : ''}
                      {node.label}
                      {node.repeated && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 light:text-indigo-700 text-[10px]">
                          repeated
                        </span>
                      )}
                      {node.status === 'base' && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 light:text-cyan-700 text-[10px]">
                          base
                        </span>
                      )}
                    </span>
                    <span className="text-[#79C0FF] light:text-sky-700">
                      {node.result !== null ? `→ ${node.result}` : '...'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="rounded-lg border border-[#21262D] light:border-slate-200 bg-[#161B22] light:bg-white p-3">
            <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-2 uppercase">
              Live Call Stack
            </div>
            <div className="space-y-1.5">
              {(snap.callStack || []).length === 0 ? (
                <div className="text-xs font-mono text-[#8B949E] light:text-slate-500">Stack empty</div>
              ) : (
                [...(snap.callStack || [])].reverse().map((s, idx) => (
                  <div
                    key={`${s.id}-${idx}`}
                    className={`px-2.5 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border text-xs font-mono transition-all duration-200 ${
                      idx === 0
                        ? 'border-cyan-400 text-cyan-300 light:text-cyan-700 algolens-key-insert'
                        : 'border-[#30363D] light:border-slate-200 text-[#58A6FF] light:text-sky-700'
                    }`}
                  >
                    {s.label}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* 2. Tower of Hanoi */}
      {snap.kind === 'hanoi' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-4 pt-4">
            {['A', 'B', 'C'].map((rodKey) => {
              const stack = snap.rods?.[rodKey] || [];
              return (
                <div
                  key={rodKey}
                  className="h-52 rounded-lg border border-[#21262D] light:border-slate-200 bg-[#161B22] light:bg-white p-3 flex flex-col justify-end items-center relative"
                >
                  <div className="w-1.5 h-36 bg-[#30363D] light:bg-slate-300 rounded-t absolute bottom-8" />
                  <div className="z-10 flex flex-col-reverse items-center gap-1 w-full">
                    {stack.map((disk) => (
                      <div
                        key={disk}
                        style={{ width: `${Math.min(95, 24 + disk * 11)}%` }}
                        className="h-5 rounded bg-indigo-500/80 border border-indigo-300/60 text-[11px] font-mono text-white flex items-center justify-center transition-all duration-200 algolens-key-insert"
                      >
                        {disk}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 text-xs font-mono font-bold text-[#8B949E] light:text-slate-600 z-10">
                    Rod {rodKey}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-xs font-mono tabular-nums text-[#8B949E] light:text-slate-600">
            Moves executed: <span className="text-[#34D399] light:text-emerald-700">{snap.moves?.length || 0}</span>
          </div>
        </div>
      )}

      {/* 3. Decision List (Subsets / Permutations / Combination Sum) */}
      {snap.kind === 'decision-list' && (
        <div className="space-y-3 font-mono text-xs">
          <div className="p-3 rounded-lg bg-[#161B22] light:bg-white border border-[#21262D] light:border-slate-200 flex flex-wrap items-center gap-2">
            <span className="text-[#8B949E] light:text-slate-600">Current Candidate:</span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 light:text-amber-800 algolens-node-pulse">
              [{snap.current?.join(', ') || '∅'}]
            </span>
            {snap.remaining !== undefined && (
              <span className="ml-auto text-[#79C0FF] light:text-sky-700 tabular-nums">
                Remaining: {snap.remaining}
              </span>
            )}
          </div>
          <div className="p-3 rounded-lg bg-[#161B22] light:bg-white border border-[#21262D] light:border-slate-200 max-h-64 overflow-y-auto">
            <div className="text-[#8B949E] light:text-slate-600 mb-2">
              Discovered Solutions ({snap.results?.length || 0})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(snap.results || []).map((r, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-emerald-50 border border-emerald-500/30 text-emerald-300 light:text-emerald-800"
                >
                  [{r.join(', ')}]
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. N-Queens Chessboard */}
      {snap.kind === 'n-queens' && (
        <div className="flex flex-col items-center gap-3">
          <div
            className="grid border border-[#30363D] light:border-slate-300 rounded overflow-hidden"
            style={{ gridTemplateColumns: `repeat(${snap.n}, minmax(0, 2.4rem))` }}
          >
            {Array.from({ length: snap.n * snap.n }, (_, idx) => {
              const r = Math.floor(idx / snap.n);
              const c = idx % snap.n;
              const hasQueen = snap.queens?.[r] === c;
              const isActive = snap.activeRow === r && snap.activeCol === c;
              const dark = (r + c) % 2 === 1;
              return (
                <div
                  key={idx}
                  className={`w-9 h-9 flex items-center justify-center text-base font-bold transition-colors duration-200 ${
                    isActive && snap.status === 'backtrack'
                      ? 'bg-red-500/40 text-red-200 light:text-red-900 algolens-node-pulse'
                      : hasQueen
                      ? 'bg-emerald-600/50 text-white light:bg-emerald-600 algolens-node-pulse'
                      : dark
                      ? 'bg-[#161B22] light:bg-slate-200'
                      : 'bg-[#21262D] light:bg-white'
                  }`}
                >
                  {hasQueen ? '♛' : isActive && snap.status === 'backtrack' ? '✕' : ''}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Sudoku 9x9 Grid */}
      {snap.kind === 'sudoku' && (
        <div className="flex justify-center overflow-x-auto">
          <div className="grid grid-cols-9 border-2 border-[#58A6FF]/50 bg-[#161B22] light:bg-white">
            {(snap.board || []).flatMap((row, r) =>
              row.map((val, c) => {
                const isOriginal = snap.original?.[r]?.[c] !== 0;
                const isActive = snap.activeCell?.[0] === r && snap.activeCell?.[1] === c;
                const borderR =
                  (c + 1) % 3 === 0 && c < 8
                    ? 'border-r-2 border-r-[#58A6FF]/50'
                    : 'border-r border-r-[#30363D] light:border-r-slate-200';
                const borderB =
                  (r + 1) % 3 === 0 && r < 8
                    ? 'border-b-2 border-b-[#58A6FF]/50'
                    : 'border-b border-b-[#30363D] light:border-b-slate-200';
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`w-8 h-8 flex items-center justify-center text-xs font-mono tabular-nums transition-colors duration-150 ${borderR} ${borderB} ${
                      isActive
                        ? snap.action === 'undo'
                          ? 'bg-red-500/30 text-red-200 light:text-red-900 algolens-node-pulse'
                          : 'bg-amber-500/30 text-amber-200 light:text-amber-900 algolens-node-pulse'
                        : isOriginal
                        ? 'text-[#E6EDF3] light:text-slate-900 font-bold bg-[#0D1117] light:bg-slate-100'
                        : 'text-[#34D399] light:text-emerald-700 font-semibold'
                    }`}
                  >
                    {val === 0 ? '' : val}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 6. Maze / Word Search Grid */}
      {(snap.kind === 'maze' || snap.kind === 'word-grid') && (
        <div className="flex justify-center overflow-x-auto">
          <div className="space-y-1">
            {(snap.maze || snap.grid || []).map((row, r) => (
              <div key={r} className="flex gap-1">
                {row.map((cell, c) => {
                  const inPath = (snap.path || []).some(([pr, pc]) => pr === r && pc === c);
                  const isActive = snap.active?.[0] === r && snap.active?.[1] === c;
                  const blocked = snap.kind === 'maze' && cell === 0;
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`w-9 h-9 rounded flex items-center justify-center text-xs font-mono font-bold border transition-all duration-150 ${
                        isActive
                          ? 'border-amber-400 bg-amber-500/30 text-amber-100 light:text-amber-900 algolens-node-pulse'
                          : inPath
                          ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200 light:text-emerald-900'
                          : blocked
                          ? 'border-[#21262D] light:border-slate-300 bg-[#090D12] light:bg-slate-300 text-[#484F58] light:text-slate-600'
                          : 'border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-slate-900'
                      }`}
                    >
                      {snap.kind === 'maze' ? (blocked ? '■' : inPath ? '•' : '') : cell}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. Greedy Views */}
      {snap.kind === 'greedy-intervals' && (
        <div className="space-y-2 text-xs font-mono tabular-nums">
          {(snap.sorted || []).map((a) => {
            const isAccepted = snap.accepted?.some((x) => x.id === a.id);
            const isRejected = snap.rejected?.some((x) => x.id === a.id);
            return (
              <div
                key={a.id}
                className={`flex items-center justify-between px-3 py-1.5 rounded border transition-all duration-200 ${
                  isAccepted
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 light:text-emerald-900'
                    : isRejected
                    ? 'border-red-500/30 bg-red-500/10 text-red-300 light:text-red-800 opacity-70'
                    : 'border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-slate-900'
                }`}
              >
                <span>{a.id}</span>
                <span>[{a.start}, {a.finish})</span>
                <span>{isAccepted ? '✓ ACCEPTED' : isRejected ? '✕ OVERLAP' : 'PENDING'}</span>
              </div>
            );
          })}
        </div>
      )}

      {snap.kind === 'greedy-knapsack' && (
        <div className="space-y-2 text-xs font-mono tabular-nums">
          <div className="text-[#8B949E] light:text-slate-600">
            Remaining Capacity:{' '}
            <span className="text-[#79C0FF] light:text-sky-700">{snap.remainingCapacity}</span> /{' '}
            {snap.capacity} | Total Value:{' '}
            <span className="text-[#34D399] light:text-emerald-700">
              {Number(snap.totalValue).toFixed(2)}
            </span>
          </div>
          {(snap.sorted || []).map((it) => {
            const sel = snap.selections?.find((s) => s.id === it.id);
            return (
              <div
                key={it.id}
                className="px-3 py-2 rounded border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-slate-900 flex items-center justify-between"
              >
                <span>
                  {it.id} (w={it.weight}, v={it.value}, ratio={it.ratio.toFixed(2)})
                </span>
                <span className={sel ? 'text-emerald-300 light:text-emerald-700' : 'text-[#8B949E] light:text-slate-500'}>
                  {sel ? `${(sel.fraction * 100).toFixed(0)}% (+${sel.takenValue.toFixed(2)})` : '0%'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {snap.kind === 'greedy-jobs' && (
        <div className="space-y-3 text-xs font-mono tabular-nums">
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {(snap.slots || []).map((job, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white text-center"
              >
                <div className="text-[#8B949E] light:text-slate-600 text-[10px]">Slot {idx + 1}</div>
                <div className="text-[#34D399] light:text-emerald-700 font-bold mt-1">
                  {job ? `${job.id} ($${job.profit})` : 'Empty'}
                </div>
              </div>
            ))}
          </div>
          <div className="text-[#79C0FF] light:text-sky-700">Total Profit: {snap.totalProfit}</div>
        </div>
      )}

      {snap.kind === 'huffman' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
          <div className="p-3 rounded border border-[#21262D] light:border-slate-200 bg-[#161B22] light:bg-white">
            <div className="text-[#8B949E] light:text-slate-600 mb-2">Priority Queue</div>
            <div className="flex flex-wrap gap-1.5">
              {(snap.queue || []).length === 0 ? (
                <span className="text-[#8B949E] light:text-slate-500">Tree Complete</span>
              ) : (
                snap.queue.map((n, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200 text-[#60A5FA] light:text-sky-700"
                  >
                    {n.symbol}:{n.freq}
                  </span>
                ))
              )}
            </div>
          </div>
          <div className="p-3 rounded border border-[#21262D] light:border-slate-200 bg-[#161B22] light:bg-white">
            <div className="text-[#8B949E] light:text-slate-600 mb-2">Generated Prefix-Free Codes</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(snap.codes || {}).map(([sym, code]) => (
                <span
                  key={sym}
                  className="px-2 py-1 rounded bg-[#0D1117] light:bg-emerald-50 border border-emerald-500/30 text-emerald-300 light:text-emerald-800"
                >
                  {sym} → {code}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {snap.kind === 'jump-game' && (
        <div className="flex flex-wrap gap-2 font-mono tabular-nums text-xs">
          {(snap.nums || []).map((val, idx) => (
            <div
              key={idx}
              className={`px-3 py-2 rounded border text-center transition-all duration-200 ${
                idx === snap.index
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200 light:text-amber-900 algolens-node-pulse'
                  : idx <= snap.maxReach
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 light:text-emerald-800'
                  : 'border-red-500/30 bg-red-500/10 text-red-300 light:text-red-800'
              }`}
            >
              <div className="text-[10px] text-[#8B949E] light:text-slate-600">[{idx}]</div>
              <div className="font-bold">{val}</div>
            </div>
          ))}
        </div>
      )}

      {snap.kind === 'platforms' && (
        <div className="space-y-2 text-xs font-mono tabular-nums">
          <div className="p-3 rounded border border-[#21262D] light:border-slate-200 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-slate-900 flex items-center justify-between">
            <span>
              Active Platforms: <strong className="text-amber-300 light:text-amber-700">{snap.active}</strong>
            </span>
            <span>
              Peak Platforms Needed: <strong className="text-emerald-300 light:text-emerald-700">{snap.maxPlatforms}</strong>
            </span>
          </div>
        </div>
      )}

      {/* 8. Dynamic Programming 1D & 2D Studio */}
      {(snap.kind === 'dp-1d' || snap.kind === 'dp-2d') && (
        <div className="space-y-3">
          {snap.formula && (
            <div className="px-3 py-2 rounded-lg bg-[#161B22] light:bg-indigo-50 border border-indigo-500/30 text-xs font-mono text-indigo-300 light:text-indigo-800">
              Recurrence: {snap.formula}
            </div>
          )}

          {snap.kind === 'dp-1d' && (
            <div className="flex flex-wrap gap-2 font-mono tabular-nums text-xs">
              {(snap.dp || []).map((val, idx) => {
                const isActive = snap.activeIndex === idx;
                const isDep = snap.dependencies?.includes(idx);
                return (
                  <div
                    key={idx}
                    className={`min-w-[3.25rem] px-2.5 py-2 rounded-lg border text-center transition-all duration-200 ${
                      isActive
                        ? 'border-amber-400 bg-amber-500/20 text-amber-100 light:text-amber-900 algolens-node-pulse'
                        : isDep
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 light:text-cyan-900'
                        : 'border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-slate-900'
                    }`}
                  >
                    <div className="text-[10px] text-[#8B949E] light:text-slate-600">
                      {isActive ? '● ' : isDep ? '← ' : ''}
                      {snap.labels ? `${snap.labels[idx]} [${idx}]` : `dp[${idx}]`}
                    </div>
                    <div className="font-bold mt-0.5">{val === null ? '—' : val}</div>
                  </div>
                );
              })}
            </div>
          )}

          {snap.kind === 'dp-2d' && (
            <div className="overflow-auto max-h-80 rounded-lg border border-[#21262D] light:border-slate-200 bg-[#141920] light:bg-white">
              <table className="w-full text-center border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="bg-[#161B22] light:bg-slate-100">
                    <th className="p-1.5 border border-[#21262D] light:border-slate-200 text-[#8B949E] light:text-slate-600">
                      DP
                    </th>
                    {(snap.colLabels || []).map((cLabel, cIdx) => (
                      <th key={cIdx} className="p-1.5 border border-[#21262D] light:border-slate-200 text-[#8B949E] light:text-slate-700">
                        {cLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(snap.dp || []).map((row, rIdx) => (
                    <tr key={rIdx}>
                      <th className="p-1.5 border border-[#21262D] light:border-slate-200 bg-[#161B22] light:bg-slate-100 text-[#8B949E] light:text-slate-700 text-left whitespace-nowrap">
                        {snap.rowLabels?.[rIdx] ?? rIdx}
                      </th>
                      {row.map((val, cIdx) => {
                        const isActive = snap.activeCell?.[0] === rIdx && snap.activeCell?.[1] === cIdx;
                        const isDep = snap.dependencies?.some(([dr, dc]) => dr === rIdx && dc === cIdx);
                        const isRecon = snap.reconstructionPath?.some(([rr, rc]) => rr === rIdx && rc === cIdx);
                        return (
                          <td
                            key={cIdx}
                            className={`p-1.5 border border-[#21262D] light:border-slate-200 transition-colors duration-150 ${
                              isActive
                                ? 'bg-amber-500/30 text-amber-100 light:text-amber-900 font-bold'
                                : isDep
                                ? 'bg-cyan-500/20 text-cyan-200 light:text-cyan-900'
                                : isRecon
                                ? 'bg-emerald-500/20 text-emerald-200 light:text-emerald-900 font-semibold'
                                : 'text-[#E6EDF3] light:text-slate-900'
                            }`}
                          >
                            {isActive ? '● ' : isRecon ? '✓ ' : ''}
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {snap.reconstruction && snap.reconstruction.length > 0 && (
            <div className="p-3 rounded-lg bg-[#161B22] light:bg-emerald-50 border border-emerald-500/30 text-xs font-mono">
              <div className="text-[#8B949E] light:text-slate-600 mb-1.5 uppercase text-[10px]">
                Solution Reconstruction
              </div>
              <div className="flex flex-wrap gap-1.5">
                {snap.reconstruction.map((item, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-white border border-emerald-500/30 text-emerald-300 light:text-emerald-800"
                  >
                    ✓ {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default AdvancedStudioVisualizer;
