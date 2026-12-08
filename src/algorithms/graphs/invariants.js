/**
 * @file invariants.js
 * Runtime & Test Invariant Validators for Graph Algorithms.
 */

export function validateTopologicalOrder(graph, order) {
  if (!Array.isArray(order) || order.length !== graph.vertices.length) {
    return { valid: false, reason: 'Order length does not match vertex count.' };
  }
  const pos = new Map();
  order.forEach((v, idx) => pos.set(v, idx));
  if (pos.size !== graph.vertices.length) {
    return { valid: false, reason: 'Order contains duplicate vertices.' };
  }
  for (const e of graph.edges) {
    if ((pos.get(e.u) ?? 0) >= (pos.get(e.v) ?? 0)) {
      return { valid: false, reason: `Topological constraint violated for edge ${e.u} -> ${e.v}.` };
    }
  }
  return { valid: true, reason: null };
}

export function validateBipartiteColoring(graph, coloring) {
  if (!coloring) return { valid: false, reason: 'Missing coloring map.' };
  for (const e of graph.edges) {
    if (coloring[e.u] !== undefined && coloring[e.u] === coloring[e.v]) {
      return { valid: false, reason: `Adjacent vertices ${e.u} and ${e.v} share color ${coloring[e.u]}.` };
    }
  }
  return { valid: true, reason: null };
}

export function validateSpanningTreeEdges(graph, mstEdges) {
  const parent = new Map(graph.vertices.map((v) => [v, v]));
  const find = (x) => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)));
      x = parent.get(x);
    }
    return x;
  };
  let totalWeight = 0;
  for (const e of mstEdges) {
    const ru = find(e.u);
    const rv = find(e.v);
    if (ru === rv) {
      return { valid: false, reason: `MST contains a cycle on edge ${e.u} -- ${e.v}.`, totalWeight };
    }
    parent.set(ru, rv);
    totalWeight += Number(e.weight);
  }
  return { valid: true, reason: null, totalWeight };
}
