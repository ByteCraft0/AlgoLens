/**
 * @file graphModel.js
 * Shared deterministic Graph Model, Adjacency builders, Preset Library, and Edge-List/Vertex-List parsers.
 */

import { GRAPH_LIMITS, clampEdgeWeight, normalizeVertexLabel } from './contracts.js';

export function createGraph({
  vertices = [],
  edges = [],
  directed = false,
  weighted = false,
  positions = {},
  layoutMode = 'circular',
} = {}) {
  const cleanVertices = [];
  const seenV = new Set();

  for (let i = 0; i < vertices.length && cleanVertices.length < GRAPH_LIMITS.MAX_VERTICES; i++) {
    const label = normalizeVertexLabel(vertices[i], i);
    if (!seenV.has(label)) {
      seenV.add(label);
      cleanVertices.push(label);
    }
  }

  const cleanEdges = [];
  const edgeKeys = new Set();

  for (const edge of edges) {
    if (cleanEdges.length >= GRAPH_LIMITS.MAX_EDGES) break;
    const u = normalizeVertexLabel(edge.u);
    const v = normalizeVertexLabel(edge.v);
    if (!seenV.has(u) || !seenV.has(v)) continue;
    if (!directed && u === v) continue;

    const w = weighted ? clampEdgeWeight(edge.weight ?? 1) : 1;
    const key = directed ? `${u}->${v}` : [u, v].sort().join('--');
    if (edgeKeys.has(key)) continue;
    edgeKeys.add(key);

    cleanEdges.push({
      id: edge.id || key,
      u,
      v,
      weight: w,
    });
  }

  const cleanPositions = {};
  for (const v of cleanVertices) {
    if (positions && positions[v] && Number.isFinite(positions[v].x) && Number.isFinite(positions[v].y)) {
      cleanPositions[v] = { x: positions[v].x, y: positions[v].y };
    }
  }

  return {
    vertices: cleanVertices,
    edges: cleanEdges,
    directed: Boolean(directed),
    weighted: Boolean(weighted),
    positions: cleanPositions,
    layoutMode,
  };
}

export function buildAdjacencyList(graph) {
  const adj = new Map();
  for (const v of graph.vertices) {
    adj.set(v, []);
  }
  for (const edge of graph.edges) {
    adj.get(edge.u)?.push({ to: edge.v, weight: edge.weight, edgeId: edge.id });
    if (!graph.directed && edge.u !== edge.v) {
      adj.get(edge.v)?.push({ to: edge.u, weight: edge.weight, edgeId: edge.id });
    }
  }
  // Deterministic neighbor ordering by vertex declaration order
  const order = new Map(graph.vertices.map((v, idx) => [v, idx]));
  for (const list of adj.values()) {
    list.sort((a, b) => (order.get(a.to) ?? 0) - (order.get(b.to) ?? 0));
  }
  return adj;
}

export function addVertexToGraph(graph, rawLabel, position = null) {
  if (graph.vertices.length >= GRAPH_LIMITS.MAX_VERTICES) {
    return { graph, error: `Maximum vertex limit (${GRAPH_LIMITS.MAX_VERTICES}) reached.` };
  }
  const label = normalizeVertexLabel(rawLabel, graph.vertices.length);
  if (graph.vertices.includes(label)) {
    return { graph, error: `Vertex "${label}" already exists.` };
  }
  const nextPositions = { ...graph.positions };
  if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) {
    nextPositions[label] = { x: position.x, y: position.y };
  }
  return {
    graph: createGraph({
      ...graph,
      vertices: [...graph.vertices, label],
      positions: nextPositions,
    }),
    error: null,
  };
}

export function removeVertexFromGraph(graph, label) {
  const nextVertices = graph.vertices.filter((v) => v !== label);
  const nextEdges = graph.edges.filter((e) => e.u !== label && e.v !== label);
  const nextPositions = { ...graph.positions };
  delete nextPositions[label];
  return createGraph({
    ...graph,
    vertices: nextVertices,
    edges: nextEdges,
    positions: nextPositions,
  });
}

export function addEdgeToGraph(graph, u, v, weight = 1) {
  if (!graph.vertices.includes(u) || !graph.vertices.includes(v)) {
    return { graph, error: 'Both endpoints must exist in the graph.' };
  }
  if (!graph.directed && u === v) {
    return { graph, error: 'Self-loops are only supported on directed graphs.' };
  }
  const key = graph.directed ? `${u}->${v}` : [u, v].sort().join('--');
  const existingIdx = graph.edges.findIndex((e) => e.id === key);
  const cleanWeight = graph.weighted ? clampEdgeWeight(weight) : 1;

  if (existingIdx >= 0) {
    const nextEdges = graph.edges.map((e, idx) =>
      idx === existingIdx ? { ...e, weight: cleanWeight } : e
    );
    return { graph: createGraph({ ...graph, edges: nextEdges }), error: null };
  }

  if (graph.edges.length >= GRAPH_LIMITS.MAX_EDGES) {
    return { graph, error: `Maximum edge limit (${GRAPH_LIMITS.MAX_EDGES}) reached.` };
  }

  return {
    graph: createGraph({
      ...graph,
      edges: [...graph.edges, { id: key, u, v, weight: cleanWeight }],
    }),
    error: null,
  };
}

export function removeEdgeFromGraph(graph, edgeId) {
  return createGraph({
    ...graph,
    edges: graph.edges.filter((e) => e.id !== edgeId),
  });
}

export function parseGraphText(vertexText, edgeText, { directed = false, weighted = false } = {}) {
  const vertices = String(vertexText || '')
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const edges = [];
  const inferredVertices = [...vertices];
  const lines = String(edgeText || '')
    .split(/\r?\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    const parts = line.split(/[\s,]+/).filter(Boolean);
    if (parts.length < 2) continue;
    const [u, v, wRaw] = parts;
    if (!inferredVertices.includes(u)) inferredVertices.push(u);
    if (!inferredVertices.includes(v)) inferredVertices.push(v);
    const weight = wRaw !== undefined ? Number(wRaw) : 1;
    edges.push({ u, v, weight: Number.isFinite(weight) ? weight : 1 });
  }

  return createGraph({
    vertices: inferredVertices,
    edges,
    directed,
    weighted,
  });
}

export function formatGraphEdgeList(graph) {
  return graph.edges
    .map((e) => (graph.weighted ? `${e.u} ${e.v} ${e.weight}` : `${e.u} ${e.v}`))
    .join('\n');
}

export const GRAPH_PRESETS = Object.freeze({
  'undirected-unweighted': {
    id: 'undirected-unweighted',
    label: 'Undirected Explorer',
    description: 'Connected undirected graph with cycle, bridge, and articulation point.',
    directed: false,
    weighted: false,
    vertices: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    edges: [
      { u: 'A', v: 'B' },
      { u: 'A', v: 'C' },
      { u: 'B', v: 'D' },
      { u: 'C', v: 'D' },
      { u: 'D', v: 'E' },
      { u: 'E', v: 'F' },
      { u: 'E', v: 'G' },
      { u: 'F', v: 'G' },
    ],
  },
  'bipartite-network': {
    id: 'bipartite-network',
    label: 'Bipartite Graph',
    description: '2-colorable bipartite graph ideal for BFS, DFS, and bipartite verification.',
    directed: false,
    weighted: false,
    vertices: ['A', 'B', 'C', 'D', 'E', 'F'],
    edges: [
      { u: 'A', v: 'D' },
      { u: 'A', v: 'E' },
      { u: 'B', v: 'D' },
      { u: 'B', v: 'F' },
      { u: 'C', v: 'E' },
      { u: 'C', v: 'F' },
    ],
  },
  'weighted-undirected': {
    id: 'weighted-undirected',
    label: 'Weighted Network (MST / Dijkstra)',
    description: 'Non-negative weighted undirected graph for Prim, Kruskal, and Dijkstra.',
    directed: false,
    weighted: true,
    vertices: ['A', 'B', 'C', 'D', 'E', 'F'],
    edges: [
      { u: 'A', v: 'B', weight: 4 },
      { u: 'A', v: 'C', weight: 2 },
      { u: 'B', v: 'C', weight: 1 },
      { u: 'B', v: 'D', weight: 5 },
      { u: 'C', v: 'D', weight: 8 },
      { u: 'C', v: 'E', weight: 10 },
      { u: 'D', v: 'E', weight: 2 },
      { u: 'D', v: 'F', weight: 6 },
      { u: 'E', v: 'F', weight: 3 },
    ],
  },
  'dag-weighted': {
    id: 'dag-weighted',
    label: 'Weighted DAG',
    description: 'Directed acyclic graph supporting Kahn, DFS Topo Sort, and DAG Shortest Path.',
    directed: true,
    weighted: true,
    vertices: ['A', 'B', 'C', 'D', 'E', 'F'],
    edges: [
      { u: 'A', v: 'B', weight: 5 },
      { u: 'A', v: 'C', weight: 3 },
      { u: 'B', v: 'C', weight: 2 },
      { u: 'B', v: 'D', weight: 6 },
      { u: 'C', v: 'D', weight: 7 },
      { u: 'C', v: 'E', weight: 4 },
      { u: 'C', v: 'F', weight: 2 },
      { u: 'D', v: 'E', weight: -1 },
      { u: 'E', v: 'F', weight: -2 },
    ],
  },
  'directed-scc': {
    id: 'directed-scc',
    label: 'Directed SCC Network',
    description: 'Directed graph with multiple strongly connected components and cycles.',
    directed: true,
    weighted: true,
    vertices: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    edges: [
      { u: 'A', v: 'B', weight: 2 },
      { u: 'B', v: 'C', weight: 3 },
      { u: 'C', v: 'A', weight: 1 },
      { u: 'B', v: 'D', weight: 4 },
      { u: 'D', v: 'E', weight: 2 },
      { u: 'E', v: 'F', weight: 1 },
      { u: 'F', v: 'D', weight: 3 },
      { u: 'E', v: 'G', weight: 5 },
    ],
  },
  'negative-cycle': {
    id: 'negative-cycle',
    label: 'Negative Cycle Graph',
    description: 'Directed weighted graph containing a reachable negative-weight cycle for Bellman-Ford.',
    directed: true,
    weighted: true,
    vertices: ['A', 'B', 'C', 'D'],
    edges: [
      { u: 'A', v: 'B', weight: 4 },
      { u: 'B', v: 'C', weight: -2 },
      { u: 'C', v: 'D', weight: -3 },
      { u: 'D', v: 'B', weight: 1 },
    ],
  },
});

export function createPresetGraph(presetId = 'undirected-unweighted') {
  const preset = GRAPH_PRESETS[presetId] || GRAPH_PRESETS['undirected-unweighted'];
  return createGraph({
    vertices: preset.vertices,
    edges: preset.edges,
    directed: preset.directed,
    weighted: preset.weighted,
    layoutMode: 'circular',
  });
}
