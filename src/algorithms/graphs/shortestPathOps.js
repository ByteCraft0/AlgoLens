/**
 * @file shortestPathOps.js
 * Shortest path engines: Unweighted BFS, Dijkstra, Bellman-Ford, Floyd-Warshall, and DAG Shortest Path.
 */

import { GraphAlgorithmId, GraphEdgeVisualState, GraphNodeVisualState } from './contracts.js';
import { buildAdjacencyList } from './graphModel.js';
import { createGraphFrameBuilder } from './frameBuilder.js';

export function runUnweightedShortestPath(graph, source, positions) {
  const start = graph.vertices.includes(source) ? source : graph.vertices[0];
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.UNWEIGHTED_SP, positions);

  const dist = Object.fromEntries(graph.vertices.map((v) => [v, Infinity]));
  const parent = Object.fromEntries(graph.vertices.map((v) => [v, null]));
  dist[start] = 0;

  const queue = [start];
  const nodeStates = { [start]: GraphNodeVisualState.SOURCE };
  const edgeStates = {};

  fb.pushFrame({
    message: `Initialize unweighted shortest paths from ${start} (dist[${start}] = 0).`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    distances: dist,
    parents: parent,
    queue,
    metrics: { settled: 1 },
  });

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    for (const { to: v, edgeId } of adj.get(u) || []) {
      if (dist[v] === Infinity) {
        dist[v] = dist[u] + 1;
        parent[v] = u;
        queue.push(v);
        nodeStates[v] = GraphNodeVisualState.VISITED;
        edgeStates[edgeId] = GraphEdgeVisualState.SHORTEST;
        fb.pushFrame({
          message: `Set dist[${v}] = ${dist[v]} via ${u}.`,
          codeLine: 7,
          nodeStates,
          edgeStates,
          distances: dist,
          parents: parent,
          queue: queue.slice(head),
          metrics: { settled: queue.length },
        });
      }
    }
  }

  const summary = {
    algorithm: GraphAlgorithmId.UNWEIGHTED_SP,
    source: start,
    distances: dist,
    parents: parent,
  };

  fb.pushFrame({
    message: `Unweighted shortest paths from ${start} computed.`,
    codeLine: 11,
    nodeStates,
    edgeStates,
    distances: dist,
    parents: parent,
    queue: [],
    metrics: { settled: queue.length },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runDijkstra(graph, source, positions) {
  const start = graph.vertices.includes(source) ? source : graph.vertices[0];
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.DIJKSTRA, positions);

  const dist = Object.fromEntries(graph.vertices.map((v) => [v, Infinity]));
  const parent = Object.fromEntries(graph.vertices.map((v) => [v, null]));
  const settled = new Set();
  dist[start] = 0;

  const nodeStates = { [start]: GraphNodeVisualState.SOURCE };
  const edgeStates = {};
  let relaxations = 0;

  fb.pushFrame({
    message: `Initialize Dijkstra at ${start} (dist[${start}] = 0).`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    distances: dist,
    parents: parent,
    metrics: { settled: 0, relaxations: 0 },
  });

  while (settled.size < graph.vertices.length) {
    let u = null;
    let best = Infinity;
    for (const v of graph.vertices) {
      if (!settled.has(v) && dist[v] < best) {
        best = dist[v];
        u = v;
      }
    }
    if (u === null) break;

    settled.add(u);
    nodeStates[u] = u === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.CURRENT;
    fb.pushFrame({
      message: `Select closest unsettled vertex ${u} (dist = ${dist[u]}).`,
      codeLine: 5,
      nodeStates,
      edgeStates,
      distances: dist,
      parents: parent,
      metrics: { settled: settled.size, relaxations },
    });

    for (const { to: v, weight, edgeId } of adj.get(u) || []) {
      const w = graph.weighted ? Number(weight) : 1;
      if (!settled.has(v) && dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        parent[v] = u;
        relaxations += 1;
        edgeStates[edgeId] = GraphEdgeVisualState.RELAXED;
        nodeStates[v] = GraphNodeVisualState.DISCOVERED;
        fb.pushFrame({
          message: `Relax ${u} -> ${v}: update dist[${v}] = ${dist[v]}.`,
          codeLine: 9,
          nodeStates,
          edgeStates,
          distances: dist,
          parents: parent,
          metrics: { settled: settled.size, relaxations },
        });
      }
    }

    nodeStates[u] = u === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.COMPLETED;
  }

  // Highlight final shortest-path tree edges
  for (const v of graph.vertices) {
    const p = parent[v];
    if (!p) continue;
    const match = graph.edges.find(
      (e) => (e.u === p && e.v === v) || (!graph.directed && e.u === v && e.v === p)
    );
    if (match) edgeStates[match.id] = GraphEdgeVisualState.SHORTEST;
  }

  const summary = {
    algorithm: GraphAlgorithmId.DIJKSTRA,
    source: start,
    distances: dist,
    parents: parent,
    relaxations,
  };

  fb.pushFrame({
    message: `Dijkstra complete from ${start} (${relaxations} relaxation(s)).`,
    codeLine: 13,
    nodeStates,
    edgeStates,
    distances: dist,
    parents: parent,
    metrics: { settled: settled.size, relaxations },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runBellmanFord(graph, source, positions) {
  const start = graph.vertices.includes(source) ? source : graph.vertices[0];
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.BELLMAN_FORD, positions);

  const dist = Object.fromEntries(graph.vertices.map((v) => [v, Infinity]));
  const parent = Object.fromEntries(graph.vertices.map((v) => [v, null]));
  dist[start] = 0;

  const nodeStates = { [start]: GraphNodeVisualState.SOURCE };
  const edgeStates = {};

  // Build directed edge list for relaxation (undirected edges expand to both directions)
  const directedEdges = [];
  for (const e of graph.edges) {
    const w = graph.weighted ? Number(e.weight) : 1;
    directedEdges.push({ u: e.u, v: e.v, weight: w, id: e.id });
    if (!graph.directed && e.u !== e.v) {
      directedEdges.push({ u: e.v, v: e.u, weight: w, id: e.id });
    }
  }

  fb.pushFrame({
    message: `Initialize Bellman-Ford from ${start} for V - 1 = ${Math.max(0, graph.vertices.length - 1)} passes.`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    distances: dist,
    parents: parent,
    metrics: { pass: 0, relaxations: 0 },
  });

  let relaxations = 0;
  for (let pass = 1; pass < graph.vertices.length; pass++) {
    let changed = false;
    for (const e of directedEdges) {
      if (dist[e.u] !== Infinity && dist[e.u] + e.weight < dist[e.v]) {
        dist[e.v] = dist[e.u] + e.weight;
        parent[e.v] = e.u;
        changed = true;
        relaxations += 1;
        edgeStates[e.id] = GraphEdgeVisualState.RELAXED;
        nodeStates[e.v] = GraphNodeVisualState.VISITED;
        fb.pushFrame({
          message: `Pass ${pass}: relax ${e.u} -> ${e.v} (weight ${e.weight}), dist[${e.v}] = ${dist[e.v]}.`,
          codeLine: 6,
          nodeStates,
          edgeStates,
          distances: dist,
          parents: parent,
          metrics: { pass, relaxations },
        });
      }
    }
    if (!changed) break;
  }

  let hasNegativeCycle = false;
  for (const e of directedEdges) {
    if (dist[e.u] !== Infinity && dist[e.u] + e.weight < dist[e.v]) {
      hasNegativeCycle = true;
      edgeStates[e.id] = GraphEdgeVisualState.CONFLICT;
      nodeStates[e.u] = GraphNodeVisualState.CYCLE;
      nodeStates[e.v] = GraphNodeVisualState.CYCLE;
    }
  }

  const summary = {
    algorithm: GraphAlgorithmId.BELLMAN_FORD,
    source: start,
    distances: dist,
    parents: parent,
    hasNegativeCycle,
    relaxations,
  };

  fb.pushFrame({
    message: hasNegativeCycle
      ? 'Negative-weight cycle reachable from source detected!'
      : `Bellman-Ford complete from ${start} with no negative cycles.`,
    codeLine: 11,
    nodeStates,
    edgeStates,
    distances: dist,
    parents: parent,
    metrics: { hasNegativeCycle: hasNegativeCycle ? 1 : 0, relaxations },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runFloydWarshall(graph, positions) {
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.FLOYD_WARSHALL, positions);
  const n = graph.vertices.length;
  const idxMap = new Map(graph.vertices.map((v, i) => [v, i]));
  const matrix = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity))
  );

  for (const e of graph.edges) {
    const u = idxMap.get(e.u);
    const v = idxMap.get(e.v);
    const w = graph.weighted ? Number(e.weight) : 1;
    if (w < matrix[u][v]) matrix[u][v] = w;
    if (!graph.directed && w < matrix[v][u]) matrix[v][u] = w;
  }

  const nodeStates = {};
  const edgeStates = {};

  fb.pushFrame({
    message: `Initialized ${n}x${n} all-pairs distance matrix.`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    matrix,
    metrics: { k: 0, updates: 0 },
  });

  let updates = 0;
  for (let k = 0; k < n; k++) {
    const kv = graph.vertices[k];
    nodeStates[kv] = GraphNodeVisualState.CURRENT;
    for (let i = 0; i < n; i++) {
      if (matrix[i][k] === Infinity) continue;
      for (let j = 0; j < n; j++) {
        if (matrix[k][j] === Infinity) continue;
        const cand = matrix[i][k] + matrix[k][j];
        if (cand < matrix[i][j]) {
          matrix[i][j] = cand;
          updates += 1;
        }
      }
    }
    fb.pushFrame({
      message: `Completed intermediate pivot k = ${kv} (${updates} total matrix updates).`,
      codeLine: 7,
      nodeStates,
      edgeStates,
      matrix,
      metrics: { k: k + 1, updates },
    });
    nodeStates[kv] = GraphNodeVisualState.COMPLETED;
  }

  let hasNegativeCycle = false;
  for (let i = 0; i < n; i++) {
    if (matrix[i][i] < 0) hasNegativeCycle = true;
  }

  const summary = {
    algorithm: GraphAlgorithmId.FLOYD_WARSHALL,
    vertices: [...graph.vertices],
    matrix: matrix.map((r) => [...r]),
    hasNegativeCycle,
    updates,
  };

  fb.pushFrame({
    message: hasNegativeCycle
      ? 'Floyd-Warshall detected a negative cycle on the matrix diagonal.'
      : `Floyd-Warshall complete (${updates} updates across ${n} vertices).`,
    codeLine: 11,
    nodeStates,
    edgeStates,
    matrix,
    metrics: { updates, hasNegativeCycle: hasNegativeCycle ? 1 : 0 },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runDagShortestPath(graph, source, positions) {
  const start = graph.vertices.includes(source) ? source : graph.vertices[0];
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.DAG_SP, positions);

  // Kahn's topological order
  const indeg = Object.fromEntries(graph.vertices.map((v) => [v, 0]));
  for (const e of graph.edges) indeg[e.v] += 1;
  const q = graph.vertices.filter((v) => indeg[v] === 0);
  const topo = [];
  let head = 0;
  while (head < q.length) {
    const u = q[head++];
    topo.push(u);
    for (const { to: v } of adj.get(u) || []) {
      indeg[v] -= 1;
      if (indeg[v] === 0) q.push(v);
    }
  }

  if (topo.length !== graph.vertices.length) {
    const summary = {
      algorithm: GraphAlgorithmId.DAG_SP,
      source: start,
      isDag: false,
      distances: null,
      order: [],
    };
    fb.pushFrame({
      message: 'Graph contains a directed cycle: DAG shortest path requires an acyclic graph.',
      codeLine: 3,
      nodeStates: {},
      edgeStates: {},
      metrics: { isDag: 0 },
      summary,
    });
    return { frames: fb.getFrames(), summary };
  }

  const dist = Object.fromEntries(graph.vertices.map((v) => [v, Infinity]));
  const parent = Object.fromEntries(graph.vertices.map((v) => [v, null]));
  dist[start] = 0;
  const nodeStates = { [start]: GraphNodeVisualState.SOURCE };
  const edgeStates = {};

  fb.pushFrame({
    message: `Topological order: ${topo.join(' -> ')}. Relaxing from ${start}.`,
    codeLine: 5,
    nodeStates,
    edgeStates,
    distances: dist,
    parents: parent,
    order: topo,
    metrics: { relaxations: 0 },
  });

  let relaxations = 0;
  for (const u of topo) {
    if (dist[u] === Infinity) continue;
    nodeStates[u] = u === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.CURRENT;
    for (const { to: v, weight, edgeId } of adj.get(u) || []) {
      const w = graph.weighted ? Number(weight) : 1;
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        parent[v] = u;
        relaxations += 1;
        edgeStates[edgeId] = GraphEdgeVisualState.SHORTEST;
        nodeStates[v] = GraphNodeVisualState.VISITED;
        fb.pushFrame({
          message: `Relax ${u} -> ${v} (w=${w}): dist[${v}] = ${dist[v]}.`,
          codeLine: 9,
          nodeStates,
          edgeStates,
          distances: dist,
          parents: parent,
          order: topo,
          metrics: { relaxations },
        });
      }
    }
    nodeStates[u] = u === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.COMPLETED;
  }

  const summary = {
    algorithm: GraphAlgorithmId.DAG_SP,
    source: start,
    isDag: true,
    order: topo,
    distances: dist,
    parents: parent,
    relaxations,
  };

  fb.pushFrame({
    message: `DAG shortest paths from ${start} complete (${relaxations} relaxations).`,
    codeLine: 12,
    nodeStates,
    edgeStates,
    distances: dist,
    parents: parent,
    order: topo,
    metrics: { relaxations, isDag: 1 },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}
