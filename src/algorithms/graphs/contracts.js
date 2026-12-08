/**
 * @file contracts.js
 * Shared Graph Contracts, Resource Limits, Visual States, Presets, and Compatibility Rules for Phase 05.
 */

export const GRAPH_LIMITS = Object.freeze({
  MAX_VERTICES: 26,
  MAX_EDGES: 120,
  MAX_FLOYD_VERTICES: 10,
  MAX_FRAMES_PER_OP: 600,
  MIN_WEIGHT: -999,
  MAX_WEIGHT: 999,
});

export const GraphNodeVisualState = Object.freeze({
  DEFAULT: 'default',
  SOURCE: 'source',
  TARGET: 'target',
  CURRENT: 'current',
  DISCOVERED: 'discovered',
  VISITED: 'visited',
  COMPLETED: 'completed',
  CYCLE: 'cycle',
  COLOR_A: 'color-a',
  COLOR_B: 'color-b',
  ARTICULATION: 'articulation',
  SCC_0: 'scc-0',
  SCC_1: 'scc-1',
  SCC_2: 'scc-2',
  SCC_3: 'scc-3',
  SCC_4: 'scc-4',
});

export const GraphEdgeVisualState = Object.freeze({
  DEFAULT: 'default',
  EXAMINED: 'examined',
  TREE: 'tree',
  RELAXED: 'relaxed',
  SHORTEST: 'shortest',
  MST: 'mst',
  BACK: 'back',
  BRIDGE: 'bridge',
  CONFLICT: 'conflict',
  DISCARDED: 'discarded',
});

export const GraphAlgorithmId = Object.freeze({
  BFS: 'graph-bfs',
  DFS: 'graph-dfs',
  CONNECTED_COMPONENTS: 'connected-components',
  BIPARTITE: 'bipartite-graph-checking',
  UNDIRECTED_CYCLE: 'undirected-cycle-detection',
  DIRECTED_CYCLE: 'directed-cycle-detection',
  TOPO_KAHN: 'topological-sort-kahn',
  TOPO_DFS: 'topological-sort-dfs',
  UNWEIGHTED_SP: 'unweighted-shortest-path',
  DIJKSTRA: 'dijkstra',
  BELLMAN_FORD: 'bellman-ford',
  FLOYD_WARSHALL: 'floyd-warshall',
  DAG_SP: 'dag-shortest-path',
  PRIM: 'prim',
  KRUSKAL: 'kruskal',
  KOSARAJU: 'kosaraju',
  TARJAN_SCC: 'tarjan-scc',
  BRIDGES: 'graph-bridges',
  ARTICULATION_POINTS: 'articulation-points',
  DSU: 'disjoint-set-union',
});

export const GRAPH_ALGORITHM_REQUIREMENTS = Object.freeze({
  [GraphAlgorithmId.BFS]: {
    directed: 'any',
    weighted: 'any',
    requiresSource: true,
    family: 'traversal',
    label: 'Breadth-First Search',
  },
  [GraphAlgorithmId.DFS]: {
    directed: 'any',
    weighted: 'any',
    requiresSource: true,
    family: 'traversal',
    label: 'Depth-First Search',
  },
  [GraphAlgorithmId.CONNECTED_COMPONENTS]: {
    directed: false,
    weighted: 'any',
    requiresSource: false,
    family: 'connectivity',
    label: 'Connected Components',
  },
  [GraphAlgorithmId.BIPARTITE]: {
    directed: false,
    weighted: 'any',
    requiresSource: false,
    family: 'connectivity',
    label: 'Bipartite Checking',
  },
  [GraphAlgorithmId.UNDIRECTED_CYCLE]: {
    directed: false,
    weighted: 'any',
    requiresSource: false,
    family: 'cycle',
    label: 'Undirected Cycle Detection',
  },
  [GraphAlgorithmId.DIRECTED_CYCLE]: {
    directed: true,
    weighted: 'any',
    requiresSource: false,
    family: 'cycle',
    label: 'Directed Cycle Detection',
  },
  [GraphAlgorithmId.TOPO_KAHN]: {
    directed: true,
    weighted: 'any',
    requiresSource: false,
    family: 'dag',
    label: "Topological Sort (Kahn's)",
  },
  [GraphAlgorithmId.TOPO_DFS]: {
    directed: true,
    weighted: 'any',
    requiresSource: false,
    family: 'dag',
    label: 'Topological Sort (DFS)',
  },
  [GraphAlgorithmId.UNWEIGHTED_SP]: {
    directed: 'any',
    weighted: 'any',
    requiresSource: true,
    family: 'shortest-path',
    label: 'Unweighted Shortest Path',
  },
  [GraphAlgorithmId.DIJKSTRA]: {
    directed: 'any',
    weighted: true,
    allowNegative: false,
    requiresSource: true,
    family: 'shortest-path',
    label: "Dijkstra's Algorithm",
  },
  [GraphAlgorithmId.BELLMAN_FORD]: {
    directed: 'any',
    weighted: true,
    allowNegative: true,
    requiresSource: true,
    family: 'shortest-path',
    label: 'Bellman-Ford Algorithm',
  },
  [GraphAlgorithmId.FLOYD_WARSHALL]: {
    directed: 'any',
    weighted: true,
    allowNegative: true,
    requiresSource: false,
    maxVertices: GRAPH_LIMITS.MAX_FLOYD_VERTICES,
    family: 'shortest-path',
    label: 'Floyd-Warshall Algorithm',
  },
  [GraphAlgorithmId.DAG_SP]: {
    directed: true,
    weighted: true,
    allowNegative: true,
    requiresSource: true,
    family: 'shortest-path',
    label: 'DAG Shortest Path',
  },
  [GraphAlgorithmId.PRIM]: {
    directed: false,
    weighted: true,
    allowNegative: true,
    requiresSource: true,
    family: 'mst',
    label: "Prim's MST",
  },
  [GraphAlgorithmId.KRUSKAL]: {
    directed: false,
    weighted: true,
    allowNegative: true,
    requiresSource: false,
    family: 'mst',
    label: "Kruskal's MST",
  },
  [GraphAlgorithmId.KOSARAJU]: {
    directed: true,
    weighted: 'any',
    requiresSource: false,
    family: 'scc',
    label: "Kosaraju's SCC",
  },
  [GraphAlgorithmId.TARJAN_SCC]: {
    directed: true,
    weighted: 'any',
    requiresSource: false,
    family: 'scc',
    label: "Tarjan's SCC",
  },
  [GraphAlgorithmId.BRIDGES]: {
    directed: false,
    weighted: 'any',
    requiresSource: false,
    family: 'connectivity',
    label: 'Bridges (Cut-Edges)',
  },
  [GraphAlgorithmId.ARTICULATION_POINTS]: {
    directed: false,
    weighted: 'any',
    requiresSource: false,
    family: 'connectivity',
    label: 'Articulation Points',
  },
  [GraphAlgorithmId.DSU]: {
    directed: false,
    weighted: 'any',
    requiresSource: false,
    family: 'dsu',
    label: 'Disjoint Set Union',
  },
});

export function checkAlgorithmCompatibility(algorithmId, graph) {
  const req = GRAPH_ALGORITHM_REQUIREMENTS[algorithmId];
  if (!req) {
    return { compatible: false, reason: `Unknown graph algorithm: ${algorithmId}` };
  }
  if (!graph || !Array.isArray(graph.vertices) || graph.vertices.length === 0) {
    return { compatible: false, reason: 'Graph must contain at least one vertex.' };
  }
  if (req.directed === true && !graph.directed) {
    return { compatible: false, reason: `${req.label} requires a directed graph.` };
  }
  if (req.directed === false && graph.directed) {
    return { compatible: false, reason: `${req.label} requires an undirected graph.` };
  }
  if (req.allowNegative === false) {
    const negEdge = (graph.edges || []).find((e) => Number(e.weight) < 0);
    if (negEdge) {
      return {
        compatible: false,
        reason: `${req.label} requires non-negative edge weights (found ${negEdge.weight} on ${negEdge.u} -> ${negEdge.v}).`,
      };
    }
  }
  if (req.maxVertices && graph.vertices.length > req.maxVertices) {
    return {
      compatible: false,
      reason: `${req.label} supports at most ${req.maxVertices} vertices in the interactive studio.`,
    };
  }
  return { compatible: true, reason: null };
}

export function normalizeVertexLabel(raw, index = 0) {
  const str = String(raw ?? '').trim().slice(0, 6);
  if (str.length > 0) return str;
  if (index < 26) return String.fromCharCode(65 + index);
  return `V${index}`;
}

export function clampEdgeWeight(weight) {
  const num = Number(weight);
  if (!Number.isFinite(num)) return 1;
  return Math.max(GRAPH_LIMITS.MIN_WEIGHT, Math.min(GRAPH_LIMITS.MAX_WEIGHT, Math.round(num)));
}
