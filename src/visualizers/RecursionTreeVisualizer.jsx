import { useMemo, useState } from 'react';
import { GitFork, ChevronDown, ChevronUp, Maximize2, Minimize2 } from 'lucide-react';

/**
 * Reusable SVG Recursion Tree Visualizer.
 * Uses deterministic in-order leaf spacing so nodes never overlap for any supported input size.
 */
export function RecursionTreeVisualizer({
  tree = null,
  activeCallId = null,
  activeBoundaries = null,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [fitToWidth, setFitToWidth] = useState(true);

  const nodes = useMemo(() => (Array.isArray(tree?.nodes) ? tree.nodes : []), [tree]);
  const rootId = tree?.rootId || null;
  const isPartitionTree = useMemo(
    () => nodes.some((n) => n.functionName === 'quickSort' || n.pivotValue !== undefined),
    [nodes]
  );

  const layout = useMemo(() => {
    if (!rootId || nodes.length === 0) {
      return { positionedNodes: [], edges: [], width: 600, height: 200, maxDepth: 0 };
    }

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const leafCount = nodes.filter((n) => !n.childIds || n.childIds.length === 0).length;
    const isCompact = leafCount > 12;

    const nodeWidth = isCompact ? 86 : 118;
    const nodeHeight = isCompact ? 48 : isPartitionTree ? 60 : 52;
    const leafGap = isCompact ? 10 : 14;
    const levelHeight = isCompact ? 72 : isPartitionTree ? 86 : 78;
    const paddingX = 24;
    const paddingTop = 20;

    const coords = new Map();
    let leafSlot = 0;
    let maxDepth = 0;

    function assignCoords(nodeId) {
      const node = nodeMap.get(nodeId);
      if (!node) return null;
      maxDepth = Math.max(maxDepth, node.depth || 0);

      const children = (node.childIds || []).filter((cid) => nodeMap.has(cid));
      let xCenter;

      if (children.length === 0) {
        xCenter = paddingX + leafSlot * (nodeWidth + leafGap) + nodeWidth / 2;
        leafSlot += 1;
      } else {
        const childCoords = children.map((cid) => assignCoords(cid)).filter(Boolean);
        xCenter =
          childCoords.length > 0
            ? (childCoords[0].xCenter + childCoords[childCoords.length - 1].xCenter) / 2
            : paddingX + nodeWidth / 2;
      }

      const yTop = paddingTop + (node.depth || 0) * levelHeight;
      const pos = {
        xCenter,
        x: xCenter - nodeWidth / 2,
        y: yTop,
        width: nodeWidth,
        height: nodeHeight,
      };
      coords.set(nodeId, pos);
      return pos;
    }

    assignCoords(rootId);

    const positionedNodes = nodes
      .map((node) => {
        const pos = coords.get(node.id);
        return pos ? { ...node, ...pos } : null;
      })
      .filter(Boolean);

    const edges = [];
    for (const node of positionedNodes) {
      for (const childId of node.childIds || []) {
        const childPos = coords.get(childId);
        const childNode = nodeMap.get(childId);
        if (childPos && childNode) {
          edges.push({
            id: `${node.id}->${childId}`,
            x1: node.xCenter,
            y1: node.y + node.height,
            x2: childPos.xCenter,
            y2: childPos.y,
            branch: childNode.branch,
            childStatus: childNode.status,
          });
        }
      }
    }

    const width = Math.max(580, leafSlot * (nodeWidth + leafGap) - leafGap + paddingX * 2);
    const height = Math.max(180, (maxDepth + 1) * levelHeight + paddingTop + 12);

    return { positionedNodes, edges, width, height, maxDepth, isCompact };
  }, [nodes, rootId, isPartitionTree]);

  const formatValuesPreview = (values, tags, isCompact, isEmptyRange) => {
    if (isEmptyRange) return '∅ (empty)';
    if (!Array.isArray(values) || values.length === 0) return '[]';
    const maxItems = isCompact ? 2 : 4;
    const formatted = values.slice(0, maxItems).map((v, i) => {
      const t = tags && tags[i] ? tags[i] : '';
      return `${v}${t}`;
    });
    if (values.length > maxItems) {
      return `[${formatted.join(', ')}, +${values.length - maxItems}]`;
    }
    return `[${formatted.join(', ')}]`;
  };

  const getNodeTheme = (node, isActiveNode) => {
    if (node.status === 'partitioning') {
      return {
        fill: '#451A03',
        stroke: '#FBBF24',
        textFill: '#FDE68A',
        badgeFill: '#FBBF24',
        badgeText: '#000000',
        symbol: '⌖',
        label: 'PART',
      };
    }
    if (node.status === 'merging') {
      return {
        fill: '#451A03',
        stroke: '#FBBF24',
        textFill: '#FDE68A',
        badgeFill: '#FBBF24',
        badgeText: '#000000',
        symbol: '⊕',
        label: 'MERGING',
      };
    }
    if (node.status === 'base-case') {
      return {
        fill: '#083344',
        stroke: '#22D3EE',
        textFill: '#A5F3FC',
        badgeFill: '#22D3EE',
        badgeText: '#000000',
        symbol: '◆',
        label: 'BASE',
      };
    }
    if (node.status === 'active' || isActiveNode) {
      return {
        fill: '#1E1B4B',
        stroke: '#818CF8',
        textFill: '#E0E7FF',
        badgeFill: '#818CF8',
        badgeText: '#000000',
        symbol: '●',
        label: 'ACTIVE',
      };
    }
    if (node.status === 'completed') {
      return {
        fill: '#052E16',
        stroke: '#34D399',
        textFill: '#A7F3D0',
        badgeFill: '#34D399',
        badgeText: '#000000',
        symbol: '✓',
        label: node.isBaseCase ? 'BASE ✓' : 'DONE',
      };
    }
    return {
      fill: '#161B22',
      stroke: '#30363D',
      textFill: '#8B949E',
      badgeFill: '#30363D',
      badgeText: '#E6EDF3',
      symbol: '◌',
      label: 'PENDING',
    };
  };

  const completedCount = nodes.filter((n) => n.status === 'completed').length;

  return (
    <div
      data-testid="recursion-tree-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs"
    >
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <GitFork className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Recursion Tree
          </h3>
          {nodes.length > 0 && (
            <span className="text-[11px] font-mono text-[#8B949E]">
              ({completedCount}/{nodes.length} resolved)
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {activeBoundaries && (
            <span className="hidden sm:inline-block text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
              Active: [{activeBoundaries.left}..{activeBoundaries.right}]
              {activeBoundaries.mid !== null && activeBoundaries.mid !== undefined
                ? ` mid=${activeBoundaries.mid}`
                : ''}
            </span>
          )}

          {!isCollapsed && nodes.length > 0 && (
            <button
              type="button"
              onClick={() => setFitToWidth((prev) => !prev)}
              title={fitToWidth ? 'Switch to 1:1 scrollable view' : 'Fit tree to panel width'}
              className="px-2 py-1 rounded text-[11px] font-mono text-[#8B949E] hover:text-[#E6EDF3] hover:bg-[#1C2128] border border-[#30363D] flex items-center space-x-1 transition-colors"
            >
              {fitToWidth ? (
                <>
                  <Maximize2 className="w-3 h-3" />
                  <span>1:1 Scroll</span>
                </>
              ) : (
                <>
                  <Minimize2 className="w-3 h-3" />
                  <span>Fit</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? 'Expand recursion tree' : 'Collapse recursion tree'}
            className="p-1 rounded text-[#8B949E] hover:text-[#E6EDF3] hover:bg-[#1C2128] transition-colors"
          >
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <>
          {nodes.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#8B949E]">
              No recursive calls generated for empty input.
            </div>
          ) : (
            <div className="w-full overflow-auto max-h-[420px] p-3 bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA]">
              <svg
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                style={
                  fitToWidth
                    ? { width: '100%', height: 'auto', minWidth: layout.width > 900 ? '680px' : undefined }
                    : { width: `${layout.width}px`, height: `${layout.height}px` }
                }
                className="mx-auto select-none font-sans"
                aria-label="Recursive Execution Tree Visualization"
              >
                {/* Edges */}
                {layout.edges.map((edge) => {
                  const isResolved = edge.childStatus === 'completed';
                  const isActiveEdge =
                    edge.childStatus === 'active' ||
                    edge.childStatus === 'merging' ||
                    edge.childStatus === 'partitioning' ||
                    edge.childStatus === 'base-case';
                  return (
                    <g key={edge.id}>
                      <line
                        x1={edge.x1}
                        y1={edge.y1}
                        x2={edge.x2}
                        y2={edge.y2}
                        stroke={
                          isActiveEdge
                            ? '#818CF8'
                            : isResolved
                            ? '#34D399'
                            : '#30363D'
                        }
                        strokeWidth={isActiveEdge ? '2' : '1.4'}
                        strokeDasharray={
                          edge.childStatus === 'pending' ? '4 3' : 'none'
                        }
                        strokeOpacity={edge.childStatus === 'pending' ? '0.65' : '0.9'}
                      />
                    </g>
                  );
                })}

                {/* Nodes */}
                {layout.positionedNodes.map((node) => {
                  const isActiveNode =
                    node.id === activeCallId ||
                    node.status === 'active' ||
                    node.status === 'merging' ||
                    node.status === 'partitioning' ||
                    node.status === 'base-case';
                  const theme = getNodeTheme(node, node.id === activeCallId);
                  const preview = formatValuesPreview(
                    node.values,
                    node.tags,
                    layout.isCompact,
                    node.isEmptyRange
                  );
                  const fullVals = (node.values || [])
                    .map((v, i) => `${v}${node.tags && node.tags[i] ? node.tags[i] : ''}`)
                    .join(', ');
                  const hasPivot = node.pivotValue !== null && node.pivotValue !== undefined;
                  const hasPi = node.partitionIndex !== null && node.partitionIndex !== undefined;
                  const isHoareNode = node.partitionScheme === 'hoare';

                  return (
                    <g
                      key={node.id}
                      data-testid={`tree-node-${node.id}`}
                      data-status={node.status}
                      className={isActiveNode ? 'algolens-node-pulse' : undefined}
                    >
                      <title>
                        {`${node.functionName}(${node.left}, ${node.right}) | Status: ${node.status}${
                          hasPivot ? ` | Pivot: ${node.pivotValue}${node.pivotTag || ''}` : ''
                        }${hasPi ? ` | ${isHoareNode ? 'Boundary' : 'pi'}: ${node.partitionIndex}` : ''} | Values: [${fullVals}]`}
                      </title>

                      {isActiveNode && (
                        <rect
                          x={node.x - 3}
                          y={node.y - 3}
                          width={node.width + 6}
                          height={node.height + 6}
                          rx="9"
                          ry="9"
                          fill="none"
                          stroke={theme.stroke}
                          strokeWidth="1.5"
                          strokeOpacity="0.45"
                        />
                      )}

                      <rect
                        x={node.x}
                        y={node.y}
                        width={node.width}
                        height={node.height}
                        rx="7"
                        ry="7"
                        fill={theme.fill}
                        stroke={theme.stroke}
                        strokeWidth={isActiveNode ? '2' : '1.3'}
                        strokeDasharray={node.status === 'pending' ? '4 3' : 'none'}
                      />

                      {/* Status Symbol Badge */}
                      <circle
                        cx={node.x + 12}
                        cy={node.y + 13}
                        r="7"
                        fill={theme.badgeFill}
                      />
                      <text
                        x={node.x + 12}
                        y={node.y + 16}
                        textAnchor="middle"
                        fill={theme.badgeText}
                        className="text-[9px] font-bold"
                      >
                        {theme.symbol}
                      </text>

                      {/* Bounds & Mid / Partition Pivot */}
                      <text
                        x={node.x + 23}
                        y={node.y + 16}
                        className="text-[9.5px] font-mono font-semibold"
                        fill={theme.textFill}
                      >
                        [{node.left}..{node.right}]
                        {!layout.isCompact &&
                        !isPartitionTree &&
                        node.mid !== null &&
                        node.mid !== undefined
                          ? ` m=${node.mid}`
                          : ''}
                        {layout.isCompact && hasPivot ? ` p=${node.pivotValue}${node.pivotTag || ''}` : ''}
                      </text>

                      {/* Pivot & Final Partition Index / Boundary (Quick Sort non-compact) */}
                      {!layout.isCompact && isPartitionTree && hasPivot && (
                        <text
                          x={node.x + node.width / 2}
                          y={node.y + 30}
                          textAnchor="middle"
                          className="text-[9px] font-mono font-semibold fill-purple-300"
                        >
                          {`piv=${node.pivotValue}${node.pivotTag || ''}${
                            hasPi
                              ? isHoareNode
                                ? ` | b=${node.partitionIndex}`
                                : ` → [${node.partitionIndex}]`
                              : ''
                          }`}
                        </text>
                      )}

                      {/* Subarray Values */}
                      <text
                        x={node.x + node.width / 2}
                        y={node.y + (layout.isCompact ? 34 : isPartitionTree ? 47 : 38)}
                        textAnchor="middle"
                        className="text-[10px] font-mono font-medium"
                        fill={node.status === 'pending' ? '#8B949E' : '#E6EDF3'}
                      >
                        {preview}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {/* Legend */}
          <div className="px-4 py-2 border-t border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] flex flex-wrap items-center gap-4 text-[11px] text-[#8B949E]">
            <span className="inline-flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#161B22] border border-dashed border-[#30363D] flex items-center justify-center text-[8px]">
                ◌
              </span>
              <span>Pending</span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-indigo-400 text-black flex items-center justify-center text-[8px] font-bold">
                ●
              </span>
              <span>Active Call</span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-cyan-400 text-black flex items-center justify-center text-[8px] font-bold">
                ◆
              </span>
              <span>Base Case</span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-amber-400 text-black flex items-center justify-center text-[8px] font-bold">
                {isPartitionTree ? '⌖' : '⊕'}
              </span>
              <span>{isPartitionTree ? 'Partitioning' : 'Merging'}</span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-emerald-400 text-black flex items-center justify-center text-[8px] font-bold">
                ✓
              </span>
              <span>Completed</span>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
