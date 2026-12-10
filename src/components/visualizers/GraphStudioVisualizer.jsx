/**
 * @file GraphStudioVisualizer.jsx
 * Interactive SVG Graph Canvas with Drag, Zoom, Pan, Fit-to-View, Animated States, and Auxiliary Algorithm Panels.
 */

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { GraphEdgeVisualState, GraphNodeVisualState } from '../../algorithms/graphs/contracts.js';
import { CANVAS_BOUNDS, computeEdgeGeometry } from '../../algorithms/graphs/layoutEngine.js';

const NODE_COLORS = {
  [GraphNodeVisualState.DEFAULT]: { fill: '#161B22', stroke: '#30363D', text: '#E6EDF3' },
  [GraphNodeVisualState.SOURCE]: { fill: '#0D9488', stroke: '#2DD4BF', text: '#FFFFFF' },
  [GraphNodeVisualState.TARGET]: { fill: '#7C3AED', stroke: '#A78BFA', text: '#FFFFFF' },
  [GraphNodeVisualState.CURRENT]: { fill: '#D97706', stroke: '#FBBF24', text: '#FFFFFF' },
  [GraphNodeVisualState.DISCOVERED]: { fill: '#1D4ED8', stroke: '#60A5FA', text: '#FFFFFF' },
  [GraphNodeVisualState.VISITED]: { fill: '#0369A1', stroke: '#38BDF8', text: '#FFFFFF' },
  [GraphNodeVisualState.COMPLETED]: { fill: '#047857', stroke: '#34D399', text: '#FFFFFF' },
  [GraphNodeVisualState.CYCLE]: { fill: '#B91C1C', stroke: '#F87171', text: '#FFFFFF' },
  [GraphNodeVisualState.COLOR_A]: { fill: '#2563EB', stroke: '#93C5FD', text: '#FFFFFF' },
  [GraphNodeVisualState.COLOR_B]: { fill: '#DB2777', stroke: '#F9A8D4', text: '#FFFFFF' },
  [GraphNodeVisualState.ARTICULATION]: { fill: '#DC2626', stroke: '#FCA5A5', text: '#FFFFFF' },
  [GraphNodeVisualState.SCC_0]: { fill: '#0F766E', stroke: '#5EEAD4', text: '#FFFFFF' },
  [GraphNodeVisualState.SCC_1]: { fill: '#4338CA', stroke: '#A5B4FC', text: '#FFFFFF' },
  [GraphNodeVisualState.SCC_2]: { fill: '#B45309', stroke: '#FCD34D', text: '#FFFFFF' },
  [GraphNodeVisualState.SCC_3]: { fill: '#9D174D', stroke: '#F9A8D4', text: '#FFFFFF' },
  [GraphNodeVisualState.SCC_4]: { fill: '#15803D', stroke: '#86EFAC', text: '#FFFFFF' },
};

const EDGE_COLORS = {
  [GraphEdgeVisualState.DEFAULT]: { stroke: '#484F58', width: 2 },
  [GraphEdgeVisualState.EXAMINED]: { stroke: '#60A5FA', width: 2.5 },
  [GraphEdgeVisualState.TREE]: { stroke: '#34D399', width: 3 },
  [GraphEdgeVisualState.RELAXED]: { stroke: '#FBBF24', width: 3 },
  [GraphEdgeVisualState.SHORTEST]: { stroke: '#2DD4BF', width: 3.5 },
  [GraphEdgeVisualState.MST]: { stroke: '#10B981', width: 3.5 },
  [GraphEdgeVisualState.BACK]: { stroke: '#F87171', width: 3 },
  [GraphEdgeVisualState.BRIDGE]: { stroke: '#FB7185', width: 3.5 },
  [GraphEdgeVisualState.CONFLICT]: { stroke: '#EF4444', width: 3.5 },
  [GraphEdgeVisualState.DISCARDED]: { stroke: '#30363D', width: 1.5, dash: '5 4' },
};

const GraphStudioVisualizer = memo(function GraphStudioVisualizer({
  frame,
  onNodeMove,
  selectedVertex,
  onVertexClick,
}) {
  const svgRef = useRef(null);
  const pointerRafRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draggingNode, setDraggingNode] = useState(null);
  const [panning, setPanning] = useState(null);

  useEffect(() => {
    return () => {
      if (pointerRafRef.current !== null) {
        cancelAnimationFrame(pointerRafRef.current);
        pointerRafRef.current = null;
      }
    };
  }, []);

  const snapshot = frame?.snapshot;
  const vertices = snapshot?.vertices || [];
  const edges = useMemo(() => snapshot?.edges || [], [snapshot]);
  const positions = useMemo(() => snapshot?.positions || {}, [snapshot]);
  const nodeStates = snapshot?.nodeStates || {};
  const edgeStates = snapshot?.edgeStates || {};
  const directed = Boolean(snapshot?.directed);
  const weighted = Boolean(snapshot?.weighted);

  const directedEdgeSet = useMemo(() => {
    const s = new Set();
    for (const e of edges) s.add(`${e.u}->${e.v}`);
    return s;
  }, [edges]);

  const edgeGeometries = useMemo(() => {
    return edges.map((edge) => {
      const fromPos = positions[edge.u];
      const toPos = positions[edge.v];
      const reverseExists =
        directed && edge.u !== edge.v && directedEdgeSet.has(`${edge.v}->${edge.u}`);
      const geom = computeEdgeGeometry(fromPos, toPos, {
        directed,
        reverseExists,
        selfLoop: edge.u === edge.v,
      });
      return { edge, geom };
    });
  }, [edges, positions, directed, directedEdgeSet]);

  const clientToSvg = useCallback(
    (clientX, clientY) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
      const scaleX = CANVAS_BOUNDS.WIDTH / rect.width;
      const scaleY = CANVAS_BOUNDS.HEIGHT / rect.height;
      const rawX = (clientX - rect.left) * scaleX;
      const rawY = (clientY - rect.top) * scaleY;
      return {
        x: (rawX - pan.x) / zoom,
        y: (rawY - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!draggingNode && !panning) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      if (pointerRafRef.current !== null) {
        cancelAnimationFrame(pointerRafRef.current);
      }
      pointerRafRef.current = requestAnimationFrame(() => {
        pointerRafRef.current = null;
        if (draggingNode && onNodeMove) {
          const pt = clientToSvg(clientX, clientY);
          onNodeMove(draggingNode, {
            x: Math.max(28, Math.min(CANVAS_BOUNDS.WIDTH - 28, Math.round(pt.x))),
            y: Math.max(28, Math.min(CANVAS_BOUNDS.HEIGHT - 28, Math.round(pt.y))),
          });
        } else if (panning) {
          const dx = clientX - panning.startX;
          const dy = clientY - panning.startY;
          setPan({ x: panning.origX + dx, y: panning.origY + dy });
        }
      });
    },
    [draggingNode, panning, clientToSvg, onNodeMove]
  );

  const handlePointerUp = useCallback(() => {
    if (pointerRafRef.current !== null) {
      cancelAnimationFrame(pointerRafRef.current);
      pointerRafRef.current = null;
    }
    setDraggingNode(null);
    setPanning(null);
  }, []);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  if (!snapshot || snapshot.kind !== 'graph') {
    return (
      <div className="h-[420px] flex items-center justify-center rounded-xl border border-[#30363D] bg-[#0D1117] text-xs font-mono text-[#8B949E]">
        No graph snapshot available.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 overflow-hidden">
        {/* Canvas Zoom/Pan Controls */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22]/90 light:bg-white/95 p-1 backdrop-blur">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
            title="Zoom in"
            className="p-1.5 rounded hover:bg-[#21262D] text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
            title="Zoom out"
            className="p-1.5 rounded hover:bg-[#21262D] text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Fit to view"
            className="p-1.5 rounded hover:bg-[#21262D] text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Reset pan/zoom"
            className="p-1.5 rounded hover:bg-[#21262D] text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${CANVAS_BOUNDS.WIDTH} ${CANVAS_BOUNDS.HEIGHT}`}
          className="w-full h-[380px] sm:h-[420px] select-none touch-none cursor-grab active:cursor-grabbing"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onPointerDown={(e) => {
            if (e.target === svgRef.current) {
              setPanning({ startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y });
            }
          }}
        >
          <defs>
            <marker
              id="graph-arrow-default"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#8B949E" />
            </marker>
            <marker
              id="graph-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2DD4BF" />
            </marker>
          </defs>

          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Edges */}
            {edgeGeometries.map(({ edge, geom }) => {
              if (!geom) return null;
              const style = EDGE_COLORS[edgeStates[edge.id]] || EDGE_COLORS[GraphEdgeVisualState.DEFAULT];
              const isHighlighted = edgeStates[edge.id] && edgeStates[edge.id] !== GraphEdgeVisualState.DEFAULT;

              return (
                <g key={edge.id}>
                  <path
                    d={geom.path}
                    pathLength={isHighlighted && !style.dash ? '1' : undefined}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth={style.width}
                    strokeDasharray={style.dash}
                    markerEnd={
                      directed
                        ? isHighlighted
                          ? 'url(#graph-arrow-active)'
                          : 'url(#graph-arrow-default)'
                        : undefined
                    }
                    className={`transition-all duration-200 ${
                      isHighlighted && !style.dash ? 'algolens-path-draw-active' : ''
                    }`}
                  />
                  {weighted && (
                    <g transform={`translate(${geom.labelX}, ${geom.labelY})`}>
                      <rect
                        x="-14"
                        y="-10"
                        width="28"
                        height="18"
                        rx="4"
                        fill="#0D1117"
                        stroke="#30363D"
                        strokeWidth="1"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        dy="-1"
                        className="text-[11px] font-mono fill-[#E6EDF3]"
                      >
                        {edge.weight}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Vertices */}
            {vertices.map((v) => {
              const pos = positions[v];
              if (!pos) return null;
              const state = nodeStates[v] || GraphNodeVisualState.DEFAULT;
              const palette = NODE_COLORS[state] || NODE_COLORS[GraphNodeVisualState.DEFAULT];
              const isSelected = selectedVertex === v;
              const distVal = snapshot.distances?.[v];

              return (
                <g
                  key={v}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  className="cursor-pointer"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingNode(v);
                    onVertexClick?.(v);
                  }}
                >
                  {isSelected && (
                    <circle
                      r={CANVAS_BOUNDS.NODE_RADIUS + 5}
                      fill="none"
                      stroke="#58A6FF"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle
                    r={CANVAS_BOUNDS.NODE_RADIUS}
                    fill={palette.fill}
                    stroke={palette.stroke}
                    strokeWidth="2.5"
                    className={`transition-colors duration-200 ${
                      state === GraphNodeVisualState.CURRENT ? 'algolens-node-pulse' : ''
                    }`}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={palette.text}
                    className="text-xs font-mono font-bold pointer-events-none"
                  >
                    {v}
                  </text>
                  {distVal !== undefined && (
                    <text
                      y={CANVAS_BOUNDS.NODE_RADIUS + 13}
                      textAnchor="middle"
                      className="text-[10px] font-mono fill-[#79C0FF] pointer-events-none"
                    >
                      {distVal === Infinity ? '∞' : `d=${distVal}`}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Auxiliary Data Structures Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
        {snapshot.order && snapshot.order.length > 0 && (
          <div className="rounded-lg border border-[#30363D] bg-[#161B22] p-3">
            <div className="text-[#8B949E] mb-1.5 uppercase tracking-wider text-[10px]">
              Order / Output Sequence
            </div>
            <div className="flex flex-wrap gap-1.5">
              {snapshot.order.map((v, i) => (
                <span
                  key={`${v}-${i}`}
                  className="px-2 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#34D399]"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>
        )}

        {(snapshot.queue || snapshot.stack) && (
          <div className="rounded-lg border border-[#30363D] bg-[#161B22] p-3">
            <div className="text-[#8B949E] mb-1.5 uppercase tracking-wider text-[10px]">
              {snapshot.queue ? 'Active Queue' : 'Active Stack'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(snapshot.queue || snapshot.stack).length === 0 ? (
                <span className="text-[#8B949E]">Empty</span>
              ) : (
                (snapshot.queue || snapshot.stack).map((v, i) => (
                  <span
                    key={`${v}-${i}`}
                    className="px-2 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#60A5FA]"
                  >
                    {v}
                  </span>
                ))
              )}
            </div>
          </div>
        )}

        {snapshot.distances && (
          <div className="rounded-lg border border-[#30363D] bg-[#161B22] p-3 md:col-span-2">
            <div className="text-[#8B949E] mb-1.5 uppercase tracking-wider text-[10px]">
              Shortest-Path Distance Table
            </div>
            <div className="flex flex-wrap gap-2">
              {vertices.map((v) => (
                <div
                  key={v}
                  className="px-2.5 py-1 rounded bg-[#0D1117] border border-[#30363D] flex items-center gap-1.5"
                >
                  <span className="text-[#8B949E]">{v}:</span>
                  <span className="text-[#E6EDF3] font-semibold">
                    {snapshot.distances[v] === Infinity ? '∞' : snapshot.distances[v]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {snapshot.matrix && (
          <div className="rounded-lg border border-[#30363D] bg-[#161B22] p-3 md:col-span-2 overflow-x-auto">
            <div className="text-[#8B949E] mb-1.5 uppercase tracking-wider text-[10px]">
              Floyd-Warshall Distance Matrix
            </div>
            <table className="w-full text-center border-collapse">
              <thead>
                <tr>
                  <th className="p-1 text-[#8B949E]" />
                  {vertices.map((v) => (
                    <th key={v} className="p-1 text-[#8B949E] border-b border-[#30363D]">
                      {v}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {snapshot.matrix.map((row, rIdx) => (
                  <tr key={vertices[rIdx]}>
                    <th className="p-1 text-[#8B949E] border-r border-[#30363D]">{vertices[rIdx]}</th>
                    {row.map((val, cIdx) => (
                      <td key={cIdx} className="p-1 border border-[#21262D] text-[#E6EDF3]">
                        {val === Infinity ? '∞' : val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {snapshot.dsuParent && (
          <div className="rounded-lg border border-[#30363D] bg-[#161B22] p-3 md:col-span-2">
            <div className="text-[#8B949E] mb-1.5 uppercase tracking-wider text-[10px]">
              DSU Parent / Rank Table
            </div>
            <div className="flex flex-wrap gap-2">
              {vertices.map((v) => (
                <div
                  key={v}
                  className="px-2.5 py-1 rounded bg-[#0D1117] border border-[#30363D] flex items-center gap-1.5"
                >
                  <span className="text-[#8B949E]">{v}→</span>
                  <span className="text-[#34D399] font-semibold">{snapshot.dsuParent[v]}</span>
                  <span className="text-[#8B949E]">(r={snapshot.dsuRank?.[v] ?? 0})</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default GraphStudioVisualizer;
