/**
 * @file advancedGraphOps.js
 * MST (Prim, Kruskal), SCC (Kosaraju, Tarjan), Bridges, Articulation Points, and DSU engines.
 */

import { GraphAlgorithmId, GraphEdgeVisualState, GraphNodeVisualState } from './contracts.js';
import { buildAdjacencyList } from './graphModel.js';
import { createGraphFrameBuilder } from './frameBuilder.js';
import { validateSpanningTreeEdges } from './invariants.js';

export function runPrim(graph, source, positions) {
  const start = graph.vertices.includes(source) ? source : graph.vertices[0];
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.PRIM, positions);

  const inMst = new Set([start]);
  const mstEdges = [];
  let totalWeight = 0;
  const nodeStates = { [start]: GraphNodeVisualState.SOURCE };
  const edgeStates = {};

  fb.pushFrame({
    message: `Start Prim's MST from ${start}.`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { mstEdges: 0, totalWeight: 0 },
  });

  while (inMst.size < graph.vertices.length) {
    let bestEdge = null;
    for (const u of inMst) {
      for (const { to: v, weight, edgeId } of adj.get(u) || []) {
        if (inMst.has(v)) continue;
        const w = graph.weighted ? Number(weight) : 1;
        if (!bestEdge || w < bestEdge.weight) {
          bestEdge = { u, v, weight: w, edgeId };
        }
      }
    }
    if (!bestEdge) break;

    inMst.add(bestEdge.v);
    mstEdges.push(bestEdge);
    totalWeight += bestEdge.weight;
    nodeStates[bestEdge.v] = GraphNodeVisualState.COMPLETED;
    edgeStates[bestEdge.edgeId] = GraphEdgeVisualState.MST;

    fb.pushFrame({
      message: `Add lightest cut-edge ${bestEdge.u} -- ${bestEdge.v} (w=${bestEdge.weight}). Total = ${totalWeight}.`,
      codeLine: 7,
      nodeStates,
      edgeStates,
      metrics: { mstEdges: mstEdges.length, totalWeight },
    });
  }

  const check = validateSpanningTreeEdges(graph, mstEdges);
  const summary = {
    algorithm: GraphAlgorithmId.PRIM,
    source: start,
    mstEdges,
    totalWeight,
    isSpanningTree: inMst.size === graph.vertices.length,
    invariantValid: check.valid,
  };

  fb.pushFrame({
    message: `Prim's MST complete: ${mstEdges.length} edge(s), total weight ${totalWeight}.`,
    codeLine: 11,
    nodeStates,
    edgeStates,
    metrics: { mstEdges: mstEdges.length, totalWeight },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runKruskal(graph, positions) {
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.KRUSKAL, positions);
  const sortedEdges = [...graph.edges]
    .map((e) => ({ ...e, weight: graph.weighted ? Number(e.weight) : 1 }))
    .sort((a, b) => a.weight - b.weight);

  const parent = Object.fromEntries(graph.vertices.map((v) => [v, v]));
  const rank = Object.fromEntries(graph.vertices.map((v) => [v, 0]));

  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  const mstEdges = [];
  let totalWeight = 0;
  const nodeStates = {};
  const edgeStates = {};

  fb.pushFrame({
    message: `Sorted ${sortedEdges.length} edges by weight for Kruskal's algorithm.`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    dsuParent: parent,
    dsuRank: rank,
    metrics: { mstEdges: 0, totalWeight: 0 },
  });

  for (const e of sortedEdges) {
    const ru = find(e.u);
    const rv = find(e.v);
    if (ru !== rv) {
      if (rank[ru] < rank[rv]) parent[ru] = rv;
      else if (rank[ru] > rank[rv]) parent[rv] = ru;
      else {
        parent[rv] = ru;
        rank[ru] += 1;
      }
      mstEdges.push(e);
      totalWeight += e.weight;
      edgeStates[e.id] = GraphEdgeVisualState.MST;
      nodeStates[e.u] = GraphNodeVisualState.COMPLETED;
      nodeStates[e.v] = GraphNodeVisualState.COMPLETED;
      fb.pushFrame({
        message: `Accept ${e.u} -- ${e.v} (w=${e.weight}): merges two components.`,
        codeLine: 6,
        nodeStates,
        edgeStates,
        dsuParent: parent,
        dsuRank: rank,
        metrics: { mstEdges: mstEdges.length, totalWeight },
      });
    } else {
      edgeStates[e.id] = GraphEdgeVisualState.DISCARDED;
    }
  }

  const check = validateSpanningTreeEdges(graph, mstEdges);
  const summary = {
    algorithm: GraphAlgorithmId.KRUSKAL,
    mstEdges,
    totalWeight,
    invariantValid: check.valid,
  };

  fb.pushFrame({
    message: `Kruskal's MST complete: ${mstEdges.length} edge(s), total weight ${totalWeight}.`,
    codeLine: 11,
    nodeStates,
    edgeStates,
    dsuParent: parent,
    dsuRank: rank,
    metrics: { mstEdges: mstEdges.length, totalWeight },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runKosaraju(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.KOSARAJU, positions);
  const visited = new Set();
  const finishStack = [];
  const nodeStates = {};
  const edgeStates = {};

  function dfs1(u) {
    visited.add(u);
    nodeStates[u] = GraphNodeVisualState.DISCOVERED;
    for (const { to: v } of adj.get(u) || []) {
      if (!visited.has(v)) dfs1(v);
    }
    finishStack.push(u);
  }

  for (const v of graph.vertices) {
    if (!visited.has(v)) dfs1(v);
  }

  fb.pushFrame({
    message: `Pass 1 complete. Finish order stack: [${finishStack.join(', ')}].`,
    codeLine: 4,
    nodeStates,
    edgeStates,
    stack: finishStack,
    metrics: { sccCount: 0 },
  });

  // Transpose adjacency
  const rev = new Map(graph.vertices.map((v) => [v, []]));
  for (const e of graph.edges) {
    rev.get(e.v)?.push(e.u);
  }

  const visited2 = new Set();
  const sccs = [];
  const palette = [
    GraphNodeVisualState.SCC_0,
    GraphNodeVisualState.SCC_1,
    GraphNodeVisualState.SCC_2,
    GraphNodeVisualState.SCC_3,
    GraphNodeVisualState.SCC_4,
  ];

  while (finishStack.length > 0) {
    const seed = finishStack.pop();
    if (visited2.has(seed)) continue;
    const comp = [];
    const colorState = palette[sccs.length % palette.length];

    function dfs2(u) {
      visited2.add(u);
      comp.push(u);
      nodeStates[u] = colorState;
      for (const v of rev.get(u) || []) {
        if (!visited2.has(v)) dfs2(v);
      }
    }

    dfs2(seed);
    sccs.push(comp);
    fb.pushFrame({
      message: `SCC #${sccs.length} extracted on transpose graph: { ${comp.join(', ')} }.`,
      codeLine: 10,
      nodeStates,
      edgeStates,
      stack: finishStack,
      metrics: { sccCount: sccs.length },
    });
  }

  const summary = {
    algorithm: GraphAlgorithmId.KOSARAJU,
    sccCount: sccs.length,
    sccs,
  };

  fb.pushFrame({
    message: `Kosaraju's algorithm found ${sccs.length} strongly connected component(s).`,
    codeLine: 13,
    nodeStates,
    edgeStates,
    metrics: { sccCount: sccs.length },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runTarjanScc(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.TARJAN_SCC, positions);

  let timer = 0;
  const disc = {};
  const low = {};
  const onStack = new Set();
  const stack = [];
  const sccs = [];
  const nodeStates = {};
  const edgeStates = {};
  const palette = [
    GraphNodeVisualState.SCC_0,
    GraphNodeVisualState.SCC_1,
    GraphNodeVisualState.SCC_2,
    GraphNodeVisualState.SCC_3,
    GraphNodeVisualState.SCC_4,
  ];

  fb.pushFrame({
    message: "Starting Tarjan's single-pass SCC discovery & low-link computation.",
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { sccCount: 0 },
  });

  function dfs(u) {
    disc[u] = low[u] = ++timer;
    stack.push(u);
    onStack.add(u);
    nodeStates[u] = GraphNodeVisualState.CURRENT;

    for (const { to: v, edgeId } of adj.get(u) || []) {
      if (!disc[v]) {
        edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        dfs(v);
        low[u] = Math.min(low[u], low[v]);
      } else if (onStack.has(v)) {
        edgeStates[edgeId] = GraphEdgeVisualState.BACK;
        low[u] = Math.min(low[u], disc[v]);
      }
    }

    if (low[u] === disc[u]) {
      const comp = [];
      const colorState = palette[sccs.length % palette.length];
      while (stack.length > 0) {
        const w = stack.pop();
        onStack.delete(w);
        comp.push(w);
        nodeStates[w] = colorState;
        if (w === u) break;
      }
      sccs.push(comp);
      fb.pushFrame({
        message: `Root ${u} (low == disc == ${disc[u]}) closes SCC #${sccs.length}: { ${comp.join(', ')} }.`,
        codeLine: 11,
        nodeStates,
        edgeStates,
        stack,
        metrics: { sccCount: sccs.length },
      });
    }
  }

  for (const v of graph.vertices) {
    if (!disc[v]) dfs(v);
  }

  const summary = {
    algorithm: GraphAlgorithmId.TARJAN_SCC,
    sccCount: sccs.length,
    sccs,
    disc,
    low,
  };

  fb.pushFrame({
    message: `Tarjan's SCC complete: ${sccs.length} component(s).`,
    codeLine: 14,
    nodeStates,
    edgeStates,
    metrics: { sccCount: sccs.length },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runBridges(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.BRIDGES, positions);

  let timer = 0;
  const disc = {};
  const low = {};
  const bridges = [];
  const nodeStates = {};
  const edgeStates = {};

  fb.pushFrame({
    message: 'Running Tarjan bridge-finding DFS across undirected graph.',
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { bridgeCount: 0 },
  });

  function dfs(u, parent) {
    disc[u] = low[u] = ++timer;
    nodeStates[u] = GraphNodeVisualState.VISITED;

    for (const { to: v, edgeId } of adj.get(u) || []) {
      if (v === parent) continue;
      if (!disc[v]) {
        edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        dfs(v, u);
        low[u] = Math.min(low[u], low[v]);
        if (low[v] > disc[u]) {
          bridges.push({ u, v, edgeId });
          edgeStates[edgeId] = GraphEdgeVisualState.BRIDGE;
          fb.pushFrame({
            message: `Bridge found: ${u} -- ${v} (low[${v}]=${low[v]} > disc[${u}]=${disc[u]}).`,
            codeLine: 8,
            nodeStates,
            edgeStates,
            metrics: { bridgeCount: bridges.length },
          });
        }
      } else {
        low[u] = Math.min(low[u], disc[v]);
      }
    }
    nodeStates[u] = GraphNodeVisualState.COMPLETED;
  }

  for (const v of graph.vertices) {
    if (!disc[v]) dfs(v, null);
  }

  const summary = {
    algorithm: GraphAlgorithmId.BRIDGES,
    bridgeCount: bridges.length,
    bridges,
  };

  fb.pushFrame({
    message: `Found ${bridges.length} bridge(s) in graph.`,
    codeLine: 12,
    nodeStates,
    edgeStates,
    metrics: { bridgeCount: bridges.length },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runArticulationPoints(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.ARTICULATION_POINTS, positions);

  let timer = 0;
  const disc = {};
  const low = {};
  const apSet = new Set();
  const nodeStates = {};
  const edgeStates = {};

  fb.pushFrame({
    message: 'Running DFS to detect articulation points (cut-vertices).',
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { articulationCount: 0 },
  });

  function dfs(u, parent) {
    disc[u] = low[u] = ++timer;
    let children = 0;
    nodeStates[u] = GraphNodeVisualState.VISITED;

    for (const { to: v, edgeId } of adj.get(u) || []) {
      if (v === parent) continue;
      if (!disc[v]) {
        children += 1;
        edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        dfs(v, u);
        low[u] = Math.min(low[u], low[v]);

        if ((parent === null && children > 1) || (parent !== null && low[v] >= disc[u])) {
          apSet.add(u);
          nodeStates[u] = GraphNodeVisualState.ARTICULATION;
          fb.pushFrame({
            message: `Articulation point detected at ${u}.`,
            codeLine: 9,
            nodeStates,
            edgeStates,
            metrics: { articulationCount: apSet.size },
          });
        }
      } else {
        low[u] = Math.min(low[u], disc[v]);
      }
    }
    if (!apSet.has(u)) {
      nodeStates[u] = GraphNodeVisualState.COMPLETED;
    }
  }

  for (const v of graph.vertices) {
    if (!disc[v]) dfs(v, null);
  }

  const articulationPoints = Array.from(apSet);
  const summary = {
    algorithm: GraphAlgorithmId.ARTICULATION_POINTS,
    articulationCount: articulationPoints.length,
    articulationPoints,
  };

  fb.pushFrame({
    message: `Found ${articulationPoints.length} articulation point(s): ${articulationPoints.join(', ') || 'none'}.`,
    codeLine: 13,
    nodeStates,
    edgeStates,
    metrics: { articulationCount: articulationPoints.length },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runDisjointSetUnion(graph, positions) {
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.DSU, positions);
  const parent = Object.fromEntries(graph.vertices.map((v) => [v, v]));
  const rank = Object.fromEntries(graph.vertices.map((v) => [v, 0]));
  const nodeStates = {};
  const edgeStates = {};

  function find(x) {
    if (parent[x] !== x) {
      parent[x] = find(parent[x]);
    }
    return parent[x];
  }

  let componentCount = graph.vertices.length;
  fb.pushFrame({
    message: `Initialized ${componentCount} singleton sets in DSU.`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    dsuParent: parent,
    dsuRank: rank,
    metrics: { componentCount },
  });

  for (const e of graph.edges) {
    const ru = find(e.u);
    const rv = find(e.v);
    if (ru !== rv) {
      if (rank[ru] < rank[rv]) parent[ru] = rv;
      else if (rank[ru] > rank[rv]) parent[rv] = ru;
      else {
        parent[rv] = ru;
        rank[ru] += 1;
      }
      componentCount -= 1;
      edgeStates[e.id] = GraphEdgeVisualState.MST;
      nodeStates[e.u] = GraphNodeVisualState.COMPLETED;
      nodeStates[e.v] = GraphNodeVisualState.COMPLETED;
      fb.pushFrame({
        message: `Union(${e.u}, ${e.v}) merged sets -> ${componentCount} disjoint set(s).`,
        codeLine: 6,
        nodeStates,
        edgeStates,
        dsuParent: parent,
        dsuRank: rank,
        metrics: { componentCount },
      });
    } else {
      edgeStates[e.id] = GraphEdgeVisualState.DISCARDED;
      fb.pushFrame({
        message: `Find(${e.u}) == Find(${e.v}) == ${ru} (already connected).`,
        codeLine: 9,
        nodeStates,
        edgeStates,
        dsuParent: parent,
        dsuRank: rank,
        metrics: { componentCount },
      });
    }
  }

  for (const v of graph.vertices) find(v);

  const summary = {
    algorithm: GraphAlgorithmId.DSU,
    componentCount,
    parent,
    rank,
  };

  fb.pushFrame({
    message: `DSU complete: ${componentCount} disjoint component(s).`,
    codeLine: 12,
    nodeStates,
    edgeStates,
    dsuParent: parent,
    dsuRank: rank,
    metrics: { componentCount },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}
