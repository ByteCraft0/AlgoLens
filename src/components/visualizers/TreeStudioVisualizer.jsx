/**
 * @file TreeStudioVisualizer.jsx
 * Polished interactive SVG tree & auxiliary structure visualizer for Phase 04.
 * Supports Binary Trees, BST, AVL, Red-Black, Heaps (+ array view), Tries, Segment Trees, and Fenwick Trees.
 */

import { memo, useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Layers } from 'lucide-react';
import { computeTreeLayout } from '../../algorithms/trees/layoutEngine.js';
import { TreeNodeVisualState } from '../../algorithms/trees/contracts.js';

const STATE_STYLES = {
  [TreeNodeVisualState.DEFAULT]: {
    fill: 'fill-[#161B22] light:fill-white',
    stroke: 'stroke-[#30363D] light:stroke-[#D0D7DE]',
    text: 'fill-[#E6EDF3] light:fill-[#1F2328]',
    glow: '',
    badge: null,
  },
  [TreeNodeVisualState.ROOT]: {
    fill: 'fill-indigo-500/20',
    stroke: 'stroke-indigo-400',
    text: 'fill-indigo-200 light:fill-indigo-900',
    glow: 'drop-shadow-[0_0_8px_rgba(129,140,248,0.45)]',
    badge: 'ROOT',
  },
  [TreeNodeVisualState.SELECTED]: {
    fill: 'fill-sky-500/25',
    stroke: 'stroke-sky-400',
    text: 'fill-sky-100 light:fill-sky-900',
    glow: 'drop-shadow-[0_0_8px_rgba(56,189,248,0.5)]',
    badge: 'SEL',
  },
  [TreeNodeVisualState.CURRENT]: {
    fill: 'fill-amber-500/25',
    stroke: 'stroke-amber-400',
    text: 'fill-amber-100 light:fill-amber-900',
    glow: 'drop-shadow-[0_0_10px_rgba(251,191,36,0.55)]',
    badge: 'CURR',
  },
  [TreeNodeVisualState.DISCOVERED]: {
    fill: 'fill-cyan-500/20',
    stroke: 'stroke-cyan-400',
    text: 'fill-cyan-100 light:fill-cyan-900',
    glow: '',
    badge: 'Q',
  },
  [TreeNodeVisualState.VISITED]: {
    fill: 'fill-slate-700/40 light:fill-slate-200',
    stroke: 'stroke-slate-400',
    text: 'fill-slate-200 light:fill-slate-800',
    glow: '',
    badge: null,
  },
  [TreeNodeVisualState.MATCHED]: {
    fill: 'fill-emerald-500/25',
    stroke: 'stroke-emerald-400',
    text: 'fill-emerald-100 light:fill-emerald-900',
    glow: 'drop-shadow-[0_0_10px_rgba(52,211,153,0.55)]',
    badge: 'OK',
  },
  [TreeNodeVisualState.INSERTED]: {
    fill: 'fill-emerald-500/30',
    stroke: 'stroke-emerald-300',
    text: 'fill-emerald-100 light:fill-emerald-900',
    glow: 'drop-shadow-[0_0_12px_rgba(16,185,129,0.6)]',
    badge: '+NEW',
  },
  [TreeNodeVisualState.PENDING_DELETION]: {
    fill: 'fill-rose-500/25',
    stroke: 'stroke-rose-400',
    text: 'fill-rose-100 light:fill-rose-900',
    glow: 'drop-shadow-[0_0_10px_rgba(244,63,94,0.5)]',
    badge: 'DEL',
  },
  [TreeNodeVisualState.ROTATING]: {
    fill: 'fill-violet-500/25',
    stroke: 'stroke-violet-400',
    text: 'fill-violet-100 light:fill-violet-900',
    glow: 'drop-shadow-[0_0_10px_rgba(167,139,250,0.55)]',
    badge: 'ROT',
  },
  [TreeNodeVisualState.IMBALANCED]: {
    fill: 'fill-rose-500/30',
    stroke: 'stroke-rose-500',
    text: 'fill-rose-100 light:fill-rose-900',
    glow: 'drop-shadow-[0_0_10px_rgba(244,63,94,0.6)]',
    badge: '!BF',
  },
  [TreeNodeVisualState.COMPLETED]: {
    fill: 'fill-emerald-500/15',
    stroke: 'stroke-emerald-500/70',
    text: 'fill-emerald-200 light:fill-emerald-900',
    glow: '',
    badge: null,
  },
};

export const TreeStudioVisualizer = memo(function TreeStudioVisualizer({
  frame,
  selectedNodeId = null,
  onSelectNode = null,
  showAddresses = false,
  showMetadata = true,
  speed = 1,
}) {
  const [zoom, setZoom] = useState(1);
  const snapshot = frame?.snapshot;

  const layout = useMemo(() => computeTreeLayout(snapshot), [snapshot]);

  const animDurationMs = speed >= 2 ? 120 : 280;

  if (!snapshot || snapshot.kind === 'hashing') {
    return (
      <div className="h-72 flex items-center justify-center text-xs font-mono text-[#8B949E]">
        No visualization snapshot available.
      </div>
    );
  }

  // Fenwick Tree specialized view (Original Array + 1-based BIT internal array with i & -i)
  if (snapshot.kind === 'fenwick-tree') {
    const arr = snapshot.array || [];
    const bit = snapshot.auxArray || [];
    const active = new Set(snapshot.activeIndices || []);
    return (
      <div className="p-4 space-y-5 bg-[radial-gradient(#30363D_1px,transparent_1px)] light:bg-[radial-gradient(#D0D7DE_1px,transparent_1px)] [background-size:18px_18px] rounded-xl border border-[#30363D] light:border-[#D0D7DE]">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] mb-2">
            Original Array (0-based public indices)
          </div>
          <div className="flex flex-wrap gap-2">
            {arr.map((val, idx) => (
              <div
                key={`orig-${idx}`}
                className="flex flex-col items-center px-3 py-2 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white shadow-sm"
              >
                <span className="text-[10px] font-mono text-[#8B949E]">[{idx}]</span>
                <span className="text-sm font-mono font-bold text-[#E6EDF3] light:text-[#1F2328]">{val}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-indigo-400 mb-2">
            Fenwick BIT Internal Array (1-based indexing • step = i &amp; -i)
          </div>
          <div className="flex flex-wrap gap-2">
            {bit.slice(1).map((val, idx0) => {
              const idx1 = idx0 + 1;
              const lsb = idx1 & -idx1;
              const isAct = active.has(idx1);
              return (
                <div
                  key={`bit-${idx1}`}
                  style={{ transitionDuration: `${animDurationMs}ms` }}
                  className={`flex flex-col items-center px-3 py-2 rounded-lg border transition-all ${
                    isAct
                      ? 'border-amber-400 bg-amber-500/20 shadow-[0_0_12px_rgba(251,191,36,0.35)] scale-105'
                      : 'border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white'
                  }`}
                >
                  <span className="text-[10px] font-mono text-[#8B949E]">
                    BIT[{idx1}] <span className="text-cyan-400">lsb={lsb}</span>
                  </span>
                  <span className="text-sm font-mono font-bold text-[#E6EDF3] light:text-[#1F2328]">{val}</span>
                  <span className="text-[9px] font-mono text-[#8B949E]">
                    [{idx1 - lsb}..{idx1 - 1}]
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const nodeStates = snapshot.nodeStates || {};
  const edgeStates = snapshot.edgeStates || {};
  const visitOrder = snapshot.visitOrder || {};
  const isRb = snapshot.kind === 'red-black';
  const isAvl = snapshot.kind === 'avl';
  const isSeg = snapshot.kind === 'segment-tree';
  const isHeap = snapshot.kind === 'min-heap' || snapshot.kind === 'max-heap' || snapshot.kind === 'priority-queue';

  return (
    <div className="space-y-3">
      {/* Canvas Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22]/80 light:bg-[#F6F8FA]">
        <div className="flex items-center gap-3 text-[11px] font-mono text-[#8B949E]">
          <span className="flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Nodes: <strong className="text-[#E6EDF3] light:text-[#1F2328]">{snapshot.size}</strong>
          </span>
          {snapshot.rotationInfo && (
            <span className="px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/40">
              Rotation: {snapshot.rotationInfo.type} @ {snapshot.rotationInfo.pivot}
            </span>
          )}
          {isRb && (
            <span className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> RED</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-700 border border-slate-400 inline-block" /> BLACK</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
            aria-label="Zoom out"
            className="p-1 rounded hover:bg-[#30363D]/60 text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono text-[#8B949E] w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
            aria-label="Zoom in"
            className="p-1 rounded hover:bg-[#30363D]/60 text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset zoom"
            className="p-1 rounded hover:bg-[#30363D]/60 text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main SVG Canvas */}
      <div className="overflow-auto rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F8FAFC] bg-[radial-gradient(#262C36_1px,transparent_1px)] light:bg-[radial-gradient(#D0D7DE_1px,transparent_1px)] [background-size:18px_18px] min-h-[290px] flex items-center justify-center p-2">
        {!snapshot.rootId ? (
          <div className="text-center py-12 space-y-1">
            <div className="text-sm font-mono text-[#8B949E]">Empty Tree</div>
            <div className="text-xs text-[#8B949E]">Use the builder or insert a value to construct the tree.</div>
          </div>
        ) : (
          <svg
            width={Math.round(layout.width * zoom)}
            height={Math.round(layout.height * zoom)}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="select-none"
            role="img"
            aria-label="Tree visualization"
          >
            {/* Edges */}
            {layout.edges.map((edge) => {
              const eState = edgeStates[edge.id];
              const isMatched = eState === 'matched';
              const isActive = eState === 'active';
              return (
                <g key={edge.id}>
                  <line
                    x1={edge.x1}
                    y1={edge.y1}
                    x2={edge.x2}
                    y2={edge.y2}
                    pathLength={isMatched ? '1' : undefined}
                    style={{ transition: `all ${animDurationMs}ms ease` }}
                    strokeWidth={isMatched ? 3.2 : isActive ? 2.6 : 1.8}
                    className={
                      isMatched
                        ? 'stroke-emerald-400 algolens-path-draw-active'
                        : isActive
                        ? 'stroke-amber-400'
                        : 'stroke-[#30363D] light:stroke-[#CBD5E1]'
                    }
                  />
                  {edge.label && (
                    <g transform={`translate(${(edge.x1 + edge.x2) / 2}, ${(edge.y1 + edge.y2) / 2})`}>
                      <rect
                        x={-9}
                        y={-9}
                        width={18}
                        height={18}
                        rx={4}
                        className="fill-[#161B22] light:fill-white stroke-[#30363D] light:stroke-[#CBD5E1]"
                      />
                      <text
                        textAnchor="middle"
                        dy="0.35em"
                        className="text-[11px] font-mono font-bold fill-cyan-300 light:fill-cyan-700"
                      >
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {snapshot.nodes.map((node) => {
              const pos = layout.positions[node.id];
              if (!pos) return null;
              const isSelected = selectedNodeId === node.id;
              const visualKey = isSelected
                ? TreeNodeVisualState.SELECTED
                : nodeStates[node.id] ||
                  (node.id === snapshot.rootId ? TreeNodeVisualState.ROOT : TreeNodeVisualState.DEFAULT);
              const style = STATE_STYLES[visualKey] || STATE_STYLES[TreeNodeVisualState.DEFAULT];
              const orderNum = visitOrder[node.id];

              const rbFill =
                isRb && visualKey === TreeNodeVisualState.DEFAULT
                  ? node.color === 'RED'
                    ? 'fill-rose-600/80'
                    : 'fill-slate-800 light:fill-slate-700'
                  : isRb && node.color === 'RED'
                  ? 'fill-rose-600/85'
                  : style.fill;

              const rbText = isRb ? 'fill-white' : style.text;

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  style={{ transition: `transform ${animDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)` }}
                  onClick={() => onSelectNode && onSelectNode(node)}
                  className={onSelectNode ? 'cursor-pointer' : ''}
                >
                  <circle
                    r={layout.nodeRadius}
                    strokeWidth={visualKey === TreeNodeVisualState.CURRENT || isSelected ? 2.8 : 2}
                    className={`${isRb ? rbFill : style.fill} ${style.stroke} ${style.glow} transition-colors ${
                      visualKey === TreeNodeVisualState.ROTATING ||
                      visualKey === TreeNodeVisualState.INSERTED
                        ? 'algolens-node-pulse'
                        : ''
                    }`}
                  />

                  {/* Main Value */}
                  <text
                    textAnchor="middle"
                    dy={isSeg ? '-0.1em' : '0.35em'}
                    className={`text-xs font-mono font-bold ${isRb ? rbText : style.text}`}
                  >
                    {snapshot.kind === 'trie' ? (node.char || '∅') : node.value}
                  </text>

                  {/* Segment Tree range */}
                  {isSeg && (
                    <text
                      textAnchor="middle"
                      dy="1.15em"
                      className="text-[9px] font-mono fill-[#8B949E]"
                    >
                      [{node.rangeL},{node.rangeR}]
                    </text>
                  )}

                  {/* Trie terminal indicator */}
                  {snapshot.kind === 'trie' && node.isTerminal && (
                    <circle
                      r={layout.nodeRadius + 4}
                      fill="none"
                      strokeDasharray="3 2"
                      className="stroke-emerald-400"
                      strokeWidth={1.5}
                    />
                  )}

                  {/* Visit order badge */}
                  {orderNum && (
                    <g transform={`translate(${layout.nodeRadius - 2}, ${-layout.nodeRadius + 2})`}>
                      <circle r={9} className="fill-indigo-500" />
                      <text textAnchor="middle" dy="0.35em" className="text-[9px] font-mono font-bold fill-white">
                        {orderNum}
                      </text>
                    </g>
                  )}

                  {/* State badge */}
                  {!orderNum && style.badge && (
                    <g transform={`translate(0, ${-layout.nodeRadius - 8})`}>
                      <text textAnchor="middle" className="text-[9px] font-mono font-bold fill-amber-300 light:fill-amber-700">
                        {style.badge}
                      </text>
                    </g>
                  )}

                  {/* Optional metadata below node */}
                  {showMetadata && isAvl && (
                    <text
                      y={layout.nodeRadius + 13}
                      textAnchor="middle"
                      className="text-[9px] font-mono fill-[#8B949E]"
                    >
                      h:{node.height} bf:{node.balanceFactor}
                    </text>
                  )}
                  {showMetadata && isRb && (
                    <text
                      y={layout.nodeRadius + 13}
                      textAnchor="middle"
                      className="text-[9px] font-mono fill-[#8B949E]"
                    >
                      {node.color}
                    </text>
                  )}
                  {showAddresses && (
                    <text
                      y={layout.nodeRadius + (isAvl || isRb ? 24 : 13)}
                      textAnchor="middle"
                      className="text-[9px] font-mono fill-cyan-400/80"
                    >
                      {node.address}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Heap Simultaneous Array Representation */}
      {isHeap && snapshot.array && (
        <div className="p-3 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] mb-2">
            Underlying Array Representation (parent = ⌊(i-1)/2⌋, left = 2i+1, right = 2i+2)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {snapshot.array.map((item, idx) => {
              const isAct = (snapshot.activeIndices || []).includes(idx);
              const isMatch = (snapshot.matchedIndices || []).includes(idx);
              const display = typeof item === 'object' ? `${item.value} (p:${item.priority})` : item;
              return (
                <div
                  key={`heap-slot-${idx}`}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-mono transition-all ${
                    isMatch
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 light:text-emerald-900'
                      : isAct
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200 light:text-amber-900'
                      : 'border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-[#E6EDF3] light:text-[#1F2328]'
                  }`}
                >
                  <span className="text-[10px] text-[#8B949E] mr-1">[{idx}]</span>
                  <strong>{display}</strong>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Segment Tree Original Array */}
      {isSeg && snapshot.array && (
        <div className="p-3 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] mb-2">
            Base Array (0-based indices)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {snapshot.array.map((val, idx) => (
              <div
                key={`seg-arr-${idx}`}
                className={`px-2.5 py-1 rounded border text-xs font-mono ${
                  (snapshot.activeIndices || []).includes(idx)
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-[#E6EDF3] light:text-[#1F2328]'
                }`}
              >
                <span className="text-[10px] text-[#8B949E] mr-1">[{idx}]</span>
                <strong>{val}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
