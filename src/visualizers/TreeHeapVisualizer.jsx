import { useMemo, useState } from 'react';
import { GitMerge, ChevronDown, ChevronUp, Maximize2, Minimize2 } from 'lucide-react';

/**
 * Reusable Binary Tree & Heap SVG Visualizer Component.
 * Supports complete binary heaps (Heap Sort with logical heap boundary + array-index mapping)
 * as well as linked Binary Search Trees (Tree Sort with in-order traversal display).
 */
export function TreeHeapVisualizer({
  treeHeap = null,
  highlightedArrayIndex = null,
  onSelectArrayIndex = null,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [fitToWidth, setFitToWidth] = useState(true);

  const nodes = useMemo(() => (Array.isArray(treeHeap?.nodes) ? treeHeap.nodes : []), [treeHeap]);
  const rootId = treeHeap?.rootId ?? (nodes.length > 0 ? nodes[0].id : null);
  const mode = treeHeap?.mode || 'heap';
  const variant = treeHeap?.variant || (mode === 'bst' ? 'bst' : 'max');
  const heapSize = typeof treeHeap?.heapSize === 'number' ? treeHeap.heapSize : null;

  const layout = useMemo(() => {
    if (!rootId || nodes.length === 0) {
      return { positionedNodes: [], edges: [], width: 560, height: 180 };
    }

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const customEdges = Array.isArray(treeHeap?.edges) ? treeHeap.edges : [];
    const edgeLookup = new Map(
      customEdges.map((e) => [`${e.fromId}->${e.toId}`, e])
    );

    const coords = new Map();
    let inOrderSlot = 0;
    let maxDepth = 0;
    const nodeRadius = nodes.length > 15 ? 18 : 22;
    const xSpacing = nodes.length > 15 ? 48 : 62;
    const levelHeight = 70;
    const paddingX = 36;
    const paddingTop = 34;

    const visited = new Set();
    function layoutInOrder(nodeId, depth) {
      if (nodeId === null || nodeId === undefined || visited.has(nodeId)) return;
      const node = nodeMap.get(nodeId);
      if (!node) return;
      visited.add(nodeId);
      maxDepth = Math.max(maxDepth, depth);

      if (node.leftId !== null && node.leftId !== undefined) {
        layoutInOrder(node.leftId, depth + 1);
      }

      const cx = paddingX + inOrderSlot * xSpacing;
      const cy = paddingTop + depth * levelHeight;
      inOrderSlot += 1;
      coords.set(nodeId, { cx, cy });

      if (node.rightId !== null && node.rightId !== undefined) {
        layoutInOrder(node.rightId, depth + 1);
      }
    }

    layoutInOrder(rootId, 0);

    // Fallback for any disconnected nodes not reachable from rootId
    for (const node of nodes) {
      if (!coords.has(node.id)) {
        const cx = paddingX + inOrderSlot * xSpacing;
        inOrderSlot += 1;
        coords.set(node.id, { cx, cy: paddingTop });
      }
    }

    const positionedNodes = nodes
      .map((node) => {
        const pos = coords.get(node.id);
        return pos ? { ...node, ...pos, radius: nodeRadius } : null;
      })
      .filter(Boolean);

    const edges = [];
    for (const node of positionedNodes) {
      for (const childKey of ['leftId', 'rightId']) {
        const childId = node[childKey];
        if (childId !== null && childId !== undefined && coords.has(childId)) {
          const childPos = coords.get(childId);
          const customEdge = edgeLookup.get(`${node.id}->${childId}`) || {};
          edges.push({
            id: `${node.id}->${childId}`,
            x1: node.xCenter ?? node.cx,
            y1: node.yCenter ?? node.cy,
            x2: childPos.cx,
            y2: childPos.cy,
            active: Boolean(customEdge.active),
            comparing: Boolean(customEdge.comparing),
            swapping: Boolean(customEdge.swapping),
            candidate: Boolean(customEdge.candidate),
          });
        }
      }
    }

    const width = Math.max(520, paddingX * 2 + Math.max(1, inOrderSlot - 1) * xSpacing);
    const height = Math.max(180, paddingTop + (maxDepth + 1) * levelHeight + 16);

    return { positionedNodes, edges, width, height };
  }, [nodes, rootId, treeHeap?.edges]);

  if (!treeHeap) {
    return (
      <div
        data-testid="tree-heap-idle"
        className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl px-4 py-3 text-xs text-[#8B949E]"
      >
        Tree / Heap representation is inactive for this execution frame.
      </div>
    );
  }

  return (
    <div
      data-testid="tree-heap-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs"
    >
      {/* Header Bar */}
      <div className="px-4 py-2.5 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <GitMerge className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {mode === 'bst'
              ? 'Binary Search Tree View'
              : variant === 'min'
                ? 'Min-Heap Tree View'
                : 'Max-Heap Tree View'}
          </h3>
          {heapSize !== null && (
            <span
              data-testid="tree-heap-size-badge"
              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300"
            >
              Heap Size: {heapSize}
            </span>
          )}
          {treeHeap.activeStepLabel && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">
              {treeHeap.activeStepLabel}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setFitToWidth((prev) => !prev)}
            className="p-1.5 rounded bg-[#0D1117] border border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3] text-[10px] font-mono flex items-center space-x-1 transition-colors"
            title={fitToWidth ? 'Switch to 1:1 scrollable view' : 'Fit tree to container width'}
          >
            {fitToWidth ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
            <span>{fitToWidth ? '1:1' : 'Fit'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label={isCollapsed ? 'Expand tree heap visualizer' : 'Collapse tree heap visualizer'}
            className="p-1.5 rounded bg-[#0D1117] border border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3] transition-colors"
          >
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="p-3 bg-[#0D1117]/60 overflow-x-auto">
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            style={!fitToWidth ? { width: `${layout.width}px`, minWidth: `${layout.width}px` } : undefined}
            className={`${fitToWidth ? 'w-full h-auto' : 'h-auto'} select-none mx-auto block`}
            aria-label="Tree and Heap SVG Visualizer"
          >
            {/* Parent-Child Links */}
            {layout.edges.map((edge) => (
              <line
                key={edge.id}
                x1={edge.x1}
                y1={edge.y1}
                x2={edge.x2}
                y2={edge.y2}
                stroke={
                  edge.swapping
                    ? '#F472B6'
                    : edge.comparing
                      ? '#FBBF24'
                      : edge.candidate
                        ? '#22D3EE'
                        : edge.active
                          ? '#6366F1'
                          : '#30363D'
                }
                strokeWidth={
                  edge.swapping || edge.active || edge.comparing || edge.candidate ? '2.5' : '1.5'
                }
              />
            ))}

            {/* Tree / Heap Nodes */}
            {layout.positionedNodes.map((node) => {
              const outsideHeap =
                heapSize !== null &&
                typeof node.arrayIndex === 'number' &&
                node.arrayIndex >= heapSize;
              const isSyncedSelected =
                highlightedArrayIndex !== null &&
                highlightedArrayIndex !== undefined &&
                node.arrayIndex === highlightedArrayIndex;

              let fill = '#1C2128';
              let stroke = '#30363D';
              const textFill = '#E6EDF3';
              let glyph = '';

              if (node.status === 'swapping') {
                fill = '#4C1D95';
                stroke = '#F472B6';
                glyph = '⇄';
              } else if (node.status === 'comparing') {
                fill = '#451A03';
                stroke = '#FBBF24';
                glyph = '?';
              } else if (node.status === 'candidate' || node.status === 'largest') {
                fill = '#083344';
                stroke = '#22D3EE';
                glyph = '★';
              } else if (node.status === 'root' || node.status === 'active') {
                fill = '#1E1B4B';
                stroke = '#818CF8';
                glyph = node.status === 'root' ? 'R' : '●';
              } else if (node.status === 'extracted') {
                fill = '#172554';
                stroke = '#38BDF8';
                glyph = '↑';
              } else if (node.status === 'finalized' || outsideHeap) {
                fill = '#052E16';
                stroke = '#34D399';
                glyph = '✓';
              }

              return (
                <g
                  key={node.id}
                  data-testid={`tree-node-${node.id}`}
                  onClick={() => {
                    if (onSelectArrayIndex && typeof node.arrayIndex === 'number') {
                      onSelectArrayIndex(node.arrayIndex);
                    }
                  }}
                  style={{ cursor: onSelectArrayIndex && typeof node.arrayIndex === 'number' ? 'pointer' : 'default' }}
                >
                  {isSyncedSelected && (
                    <circle
                      data-testid="tree-synced-selected"
                      cx={node.cx}
                      cy={node.cy}
                      r={node.radius + 5}
                      fill="none"
                      stroke="#22D3EE"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={node.radius}
                    fill={fill}
                    stroke={isSyncedSelected ? '#22D3EE' : stroke}
                    strokeWidth={isSyncedSelected ? '2.5' : '2'}
                    opacity={outsideHeap && node.status !== 'extracted' ? 0.65 : 1}
                  />
                  <text
                    x={node.cx}
                    y={node.cy + 4}
                    textAnchor="middle"
                    fill={textFill}
                    className="text-xs font-mono font-bold"
                  >
                    {node.value}
                    {node.tag || ''}
                  </text>
                  {typeof node.arrayIndex === 'number' && (
                    <text
                      x={node.cx}
                      y={node.cy + node.radius + 12}
                      textAnchor="middle"
                      className="text-[9px] font-mono fill-[#8B949E]"
                    >
                      [{node.arrayIndex}]
                    </text>
                  )}
                  {glyph && (
                    <text
                      x={node.cx + node.radius - 2}
                      y={node.cy - node.radius + 5}
                      textAnchor="middle"
                      className="text-[9px] font-mono font-bold fill-amber-300"
                    >
                      {glyph}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {Array.isArray(treeHeap.traversalOrder) && treeHeap.traversalOrder.length > 0 && (
            <div className="mt-2 pt-2 border-t border-[#30363D]/60 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="text-[#8B949E]">In-Order Harvest:</span>
              {treeHeap.traversalOrder.map((val, idx) => (
                <span
                  key={`${val}-${idx}`}
                  className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                >
                  {val}
                </span>
              ))}
            </div>
          )}

          <div className="mt-2 pt-2 border-t border-[#30363D]/50 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#8B949E]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-indigo-300">R Subtree Root</span>
              <span className="text-cyan-300">★ Candidate</span>
              <span className="text-amber-300">? Comparing</span>
              <span className="text-pink-300">⇄ Swapping</span>
              <span className="text-sky-300">↑ Extracted</span>
              <span className="text-emerald-300">✓ Finalized</span>
            </div>
            {heapSize === 0 && (
              <span className="text-emerald-400">Active Heap Empty</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
