/**
 * @file routePlanner.js
 * Deterministic Dijkstra & A* Route Planner engine for P05 Laboratory 02.
 * Supports both 2D Grids and weighted Road Networks with provably admissible heuristics.
 * Rejects negative edge weights explicitly.
 */

export const MAX_GRID_DIM = 16;

export function manhattanHeuristic(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function octileHeuristic(a, b) {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

/**
 * Build a graph representation from a 2D grid.
 * @param {{ rows: number, cols: number, obstacles: Set<string>|string[], allowDiagonal?: boolean }} config
 */
export function buildGridGraph({ rows = 8, cols = 10, obstacles = [], allowDiagonal = false } = {}) {
  const R = Math.max(2, Math.min(MAX_GRID_DIM, rows));
  const C = Math.max(2, Math.min(MAX_GRID_DIM, cols));
  const blocked = obstacles instanceof Set ? obstacles : new Set(obstacles);
  const nodes = new Map();
  const adj = new Map();

  const dirs4 = [
    [0, 1, 1],
    [1, 0, 1],
    [0, -1, 1],
    [-1, 0, 1],
  ];
  const dirs8 = [
    ...dirs4,
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];
  const dirs = allowDiagonal ? dirs8 : dirs4;

  for (let r = 0; r < R; r += 1) {
    for (let c = 0; c < C; c += 1) {
      const id = `${r},${c}`;
      if (blocked.has(id)) continue;
      nodes.set(id, { id, x: c, y: r, label: id });
      const edges = [];
      for (const [dr, dc, w] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        const nid = `${nr},${nc}`;
        if (nr >= 0 && nr < R && nc >= 0 && nc < C && !blocked.has(nid)) {
          edges.push({ to: nid, weight: w });
        }
      }
      adj.set(id, edges);
    }
  }

  return {
    kind: 'grid',
    rows: R,
    cols: C,
    allowDiagonal,
    nodes,
    adj,
    hasNegativeEdge: false,
  };
}

/**
 * Build a weighted road graph from node and edge lists.
 * Explicitly detects negative edge weights so callers reject them cleanly.
 */
export function buildRoadGraph({ nodes = [], edges = [], directed = false } = {}) {
  const nodeMap = new Map();
  const adj = new Map();
  let hasNegativeEdge = false;

  for (const n of nodes) {
    nodeMap.set(n.id, { id: n.id, x: Number(n.x) || 0, y: Number(n.y) || 0, label: n.label || n.id });
    adj.set(n.id, []);
  }

  for (const e of edges) {
    if (e.blocked) continue;
    const w = Number(e.weight);
    if (!Number.isFinite(w) || w < 0) {
      hasNegativeEdge = true;
    }
    if (adj.has(e.from) && nodeMap.has(e.to)) {
      adj.get(e.from).push({ to: e.to, weight: w });
    }
    if (!directed && adj.has(e.to) && nodeMap.has(e.from)) {
      adj.get(e.to).push({ to: e.from, weight: w });
    }
  }

  return {
    kind: 'road',
    directed,
    nodes: nodeMap,
    adj,
    hasNegativeEdge,
  };
}

/**
 * Run Dijkstra or A* deterministically with full step trace and telemetry.
 * For weighted road graphs, heuristic defaults to 0 (always admissible regardless of custom road weights).
 */
export function runShortestPath({
  graph,
  startId,
  goalId,
  algorithm = 'dijkstra', // 'dijkstra' | 'astar'
  heuristicMode = 'auto', // 'auto' | 'manhattan' | 'octile' | 'zero'
} = {}) {
  if (!graph || graph.hasNegativeEdge) {
    return {
      valid: false,
      error: 'Negative edge weights are rejected: Dijkstra and A* require non-negative edge weights.',
      steps: [],
      path: [],
      reachable: false,
    };
  }
  if (!graph.nodes.has(startId) || !graph.nodes.has(goalId)) {
    return {
      valid: false,
      error: 'Start or destination node is missing or blocked.',
      steps: [],
      path: [],
      reachable: false,
    };
  }

  const goalNode = graph.nodes.get(goalId);
  const computeH = (nodeId) => {
    if (algorithm !== 'astar' || heuristicMode === 'zero') return 0;
    const node = graph.nodes.get(nodeId);
    if (!node || !goalNode) return 0;
    if (graph.kind === 'grid') {
      if (heuristicMode === 'octile' || (heuristicMode === 'auto' && graph.allowDiagonal)) {
        return octileHeuristic(node, goalNode);
      }
      return manhattanHeuristic(node, goalNode);
    }
    // For arbitrary user-weighted road graphs, geometric distance is NOT guaranteed admissible -> fallback to 0
    return 0;
  };

  const gScore = new Map();
  const fScore = new Map();
  const prev = new Map();
  const explored = new Set();
  const openSet = new Set([startId]);

  for (const id of graph.nodes.keys()) {
    gScore.set(id, Infinity);
    fScore.set(id, Infinity);
  }
  gScore.set(startId, 0);
  fScore.set(startId, computeH(startId));

  let nodesExpanded = 0;
  let edgesExamined = 0;
  let relaxations = 0;
  let maxFrontierSize = 1;
  const steps = [];

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  while (openSet.size > 0) {
    maxFrontierSize = Math.max(maxFrontierSize, openSet.size);

    // Deterministic minimum extraction: lowest fScore, tie-break by gScore then nodeId
    let current = null;
    let bestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id);
      if (
        f < bestF - 1e-12 ||
        (Math.abs(f - bestF) <= 1e-12 && (current === null || id.localeCompare(current) < 0))
      ) {
        bestF = f;
        current = id;
      }
    }

    openSet.delete(current);
    explored.add(current);
    nodesExpanded += 1;

    steps.push({
      op: 'expand',
      currentNode: current,
      explored: Array.from(explored),
      frontier: Array.from(openSet),
      distances: Object.fromEntries(gScore),
      relaxedEdge: null,
      explanation: `Expanded ${current} (g=${Number(gScore.get(current)).toFixed(2)}, f=${Number(fScore.get(current)).toFixed(2)}).`,
    });

    if (current === goalId) {
      break;
    }

    const neighbors = graph.adj.get(current) || [];
    for (const edge of neighbors) {
      edgesExamined += 1;
      const tentativeG = gScore.get(current) + edge.weight;
      if (tentativeG + 1e-12 < gScore.get(edge.to)) {
        gScore.set(edge.to, tentativeG);
        fScore.set(edge.to, tentativeG + computeH(edge.to));
        prev.set(edge.to, current);
        // Reopen if previously explored with a worse score
        explored.delete(edge.to);
        openSet.add(edge.to);
        relaxations += 1;
        steps.push({
          op: 'relax',
          currentNode: current,
          explored: Array.from(explored),
          frontier: Array.from(openSet),
          distances: Object.fromEntries(gScore),
          relaxedEdge: { from: current, to: edge.to, weight: edge.weight },
          explanation: `Relaxed ${current} -> ${edge.to} (new g=${tentativeG.toFixed(2)}).`,
        });
      }
    }
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const finalCost = gScore.get(goalId);
  const reachable = Number.isFinite(finalCost);

  const path = [];
  if (reachable) {
    let cur = goalId;
    while (cur !== undefined) {
      path.unshift(cur);
      if (cur === startId) break;
      cur = prev.get(cur);
    }
  }

  steps.push({
    op: reachable ? 'path-found' : 'unreachable',
    currentNode: reachable ? goalId : null,
    explored: Array.from(explored),
    frontier: Array.from(openSet),
    distances: Object.fromEntries(gScore),
    path,
    reachable,
    explanation: reachable
      ? `Shortest path found (${path.length} nodes, cost ${finalCost.toFixed(2)}).`
      : `Destination ${goalId} is unreachable from ${startId}.`,
  });

  return {
    valid: true,
    algorithm,
    reachable,
    path,
    cost: reachable ? Number(finalCost.toFixed(4)) : Infinity,
    steps,
    telemetry: {
      nodesExpanded,
      edgesExamined,
      relaxations,
      maxFrontierSize,
      finalPathCost: reachable ? Number(finalCost.toFixed(2)) : null,
      pathLength: path.length,
      measuredMs: Number((t1 - t0).toFixed(3)),
    },
  };
}

export const ROUTE_PRESETS = Object.freeze([
  {
    id: 'open-grid',
    label: 'Open 8×10 Grid',
    mode: 'grid',
    rows: 8,
    cols: 10,
    start: '1,1',
    goal: '6,8',
    obstacles: [],
  },
  {
    id: 'obstacle-grid',
    label: 'Obstacle-Heavy Grid',
    mode: 'grid',
    rows: 8,
    cols: 10,
    start: '1,1',
    goal: '6,8',
    obstacles: ['0,4', '1,4', '2,4', '3,4', '4,4', '5,4', '5,2', '6,2', '3,6', '4,6', '5,6'],
  },
  {
    id: 'unreachable-dest',
    label: 'Unreachable Destination',
    mode: 'grid',
    rows: 6,
    cols: 8,
    start: '1,1',
    goal: '4,6',
    obstacles: ['0,4', '1,4', '2,4', '3,4', '4,4', '5,4'],
  },
  {
    id: 'weighted-roads',
    label: 'Fictional City Road Network',
    mode: 'road',
    start: 'Central',
    goal: 'Harbor',
    nodes: [
      { id: 'Central', x: 60, y: 120, label: 'Central' },
      { id: 'North', x: 180, y: 40, label: 'Northgate' },
      { id: 'Midtown', x: 190, y: 140, label: 'Midtown' },
      { id: 'South', x: 180, y: 230, label: 'Southpark' },
      { id: 'Tech', x: 320, y: 80, label: 'Tech Hub' },
      { id: 'Harbor', x: 430, y: 150, label: 'Harbor' },
    ],
    edges: [
      { id: 'e1', from: 'Central', to: 'North', weight: 4 },
      { id: 'e2', from: 'Central', to: 'Midtown', weight: 2 },
      { id: 'e3', from: 'Central', to: 'South', weight: 7 },
      { id: 'e4', from: 'North', to: 'Tech', weight: 3 },
      { id: 'e5', from: 'Midtown', to: 'Tech', weight: 5 },
      { id: 'e6', from: 'Midtown', to: 'South', weight: 2 },
      { id: 'e7', from: 'South', to: 'Harbor', weight: 4 },
      { id: 'e8', from: 'Tech', to: 'Harbor', weight: 6 },
    ],
  },
]);
