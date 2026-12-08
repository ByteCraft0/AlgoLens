/**
 * @file traversalOps.js
 * Graph traversal, connectivity, bipartite checking, cycle detection, and topological sorting engines.
 */

import { GraphAlgorithmId, GraphEdgeVisualState, GraphNodeVisualState } from './contracts.js';
import { buildAdjacencyList } from './graphModel.js';
import { createGraphFrameBuilder } from './frameBuilder.js';
import { validateBipartiteColoring, validateTopologicalOrder } from './invariants.js';

export function runBfs(graph, source, positions) {
  const start = graph.vertices.includes(source) ? source : graph.vertices[0];
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.BFS, positions);

  const visited = new Set([start]);
  const queue = [start];
  const order = [];
  const nodeStates = { [start]: GraphNodeVisualState.SOURCE };
  const edgeStates = {};
  const distances = { [start]: 0 };
  const parents = { [start]: null };

  fb.pushFrame({
    message: `Initialize BFS at source vertex ${start}.`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    distances,
    parents,
    queue,
    order,
    metrics: { visitedCount: 1, edgeChecks: 0 },
  });

  let edgeChecks = 0;
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    nodeStates[u] = u === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.CURRENT;
    order.push(u);

    fb.pushFrame({
      message: `Dequeue ${u} (distance ${distances[u]}) and inspect neighbors.`,
      codeLine: 4,
      nodeStates,
      edgeStates,
      distances,
      parents,
      queue: queue.slice(head),
      order,
      metrics: { visitedCount: visited.size, edgeChecks },
    });

    for (const { to: v, edgeId } of adj.get(u) || []) {
      edgeChecks += 1;
      if (!visited.has(v)) {
        visited.add(v);
        distances[v] = distances[u] + 1;
        parents[v] = u;
        queue.push(v);
        nodeStates[v] = GraphNodeVisualState.DISCOVERED;
        edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        fb.pushFrame({
          message: `Discover ${v} from ${u} at distance ${distances[v]}.`,
          codeLine: 8,
          nodeStates,
          edgeStates,
          distances,
          parents,
          queue: queue.slice(head),
          order,
          metrics: { visitedCount: visited.size, edgeChecks },
        });
      } else if (!edgeStates[edgeId]) {
        edgeStates[edgeId] = GraphEdgeVisualState.EXAMINED;
      }
    }

    if (u !== start) {
      nodeStates[u] = GraphNodeVisualState.VISITED;
    }
  }

  for (const v of order) {
    nodeStates[v] = v === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.COMPLETED;
  }

  const summary = {
    algorithm: GraphAlgorithmId.BFS,
    source: start,
    order,
    distances,
    parents,
    visitedCount: visited.size,
  };

  fb.pushFrame({
    message: `BFS complete. Traversal order: ${order.join(' -> ')}.`,
    codeLine: 12,
    nodeStates,
    edgeStates,
    distances,
    parents,
    queue: [],
    order,
    metrics: { visitedCount: visited.size, edgeChecks },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runDfs(graph, source, positions) {
  const start = graph.vertices.includes(source) ? source : graph.vertices[0];
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.DFS, positions);

  const visited = new Set();
  const order = [];
  const finishOrder = [];
  const stack = [];
  const nodeStates = {};
  const edgeStates = {};
  const parents = { [start]: null };
  let edgeChecks = 0;

  fb.pushFrame({
    message: `Initialize DFS from source vertex ${start}.`,
    codeLine: 1,
    nodeStates,
    edgeStates,
    parents,
    stack,
    order,
    metrics: { visitedCount: 0, edgeChecks },
  });

  function dfs(u) {
    visited.add(u);
    order.push(u);
    stack.push(u);
    nodeStates[u] = u === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.CURRENT;

    fb.pushFrame({
      message: `Visit ${u} (stack depth ${stack.length}).`,
      codeLine: 3,
      nodeStates,
      edgeStates,
      parents,
      stack,
      order,
      metrics: { visitedCount: visited.size, edgeChecks },
    });

    for (const { to: v, edgeId } of adj.get(u) || []) {
      edgeChecks += 1;
      if (!visited.has(v)) {
        parents[v] = u;
        edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        dfs(v);
        nodeStates[u] = u === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.CURRENT;
      } else if (!edgeStates[edgeId]) {
        edgeStates[edgeId] = GraphEdgeVisualState.EXAMINED;
      }
    }

    stack.pop();
    finishOrder.push(u);
    nodeStates[u] = u === start ? GraphNodeVisualState.SOURCE : GraphNodeVisualState.COMPLETED;
    fb.pushFrame({
      message: `Finish ${u} and backtrack.`,
      codeLine: 9,
      nodeStates,
      edgeStates,
      parents,
      stack,
      order,
      metrics: { visitedCount: visited.size, edgeChecks },
    });
  }

  dfs(start);

  const summary = {
    algorithm: GraphAlgorithmId.DFS,
    source: start,
    order,
    finishOrder,
    parents,
    visitedCount: visited.size,
  };

  fb.pushFrame({
    message: `DFS complete. Discovery order: ${order.join(' -> ')}.`,
    codeLine: 11,
    nodeStates,
    edgeStates,
    parents,
    stack: [],
    order,
    metrics: { visitedCount: visited.size, edgeChecks },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runConnectedComponents(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.CONNECTED_COMPONENTS, positions);
  const visited = new Set();
  const components = [];
  const componentMap = {};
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
    message: 'Scanning vertices to partition undirected graph into connected components.',
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { componentCount: 0 },
  });

  for (const seed of graph.vertices) {
    if (visited.has(seed)) continue;
    const compIdx = components.length;
    const colorState = palette[compIdx % palette.length];
    const comp = [];
    const queue = [seed];
    visited.add(seed);

    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      comp.push(u);
      componentMap[u] = compIdx;
      nodeStates[u] = colorState;

      for (const { to: v, edgeId } of adj.get(u) || []) {
        if (!visited.has(v)) {
          visited.add(v);
          queue.push(v);
          edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        }
      }
    }

    components.push(comp);
    fb.pushFrame({
      message: `Component #${compIdx + 1}: { ${comp.join(', ')} }.`,
      codeLine: 7,
      nodeStates,
      edgeStates,
      order: components.flat(),
      metrics: { componentCount: components.length },
    });
  }

  const summary = {
    algorithm: GraphAlgorithmId.CONNECTED_COMPONENTS,
    componentCount: components.length,
    components,
    componentMap,
  };

  fb.pushFrame({
    message: `Found ${components.length} connected component(s).`,
    codeLine: 10,
    nodeStates,
    edgeStates,
    order: components.flat(),
    metrics: { componentCount: components.length },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runBipartiteCheck(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.BIPARTITE, positions);
  const color = {};
  const nodeStates = {};
  const edgeStates = {};
  let isBipartite = true;
  let conflictEdge = null;

  fb.pushFrame({
    message: 'Starting 2-coloring BFS across all connected components.',
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { coloredCount: 0 },
  });

  for (const seed of graph.vertices) {
    if (color[seed] !== undefined) continue;
    color[seed] = 0;
    nodeStates[seed] = GraphNodeVisualState.COLOR_A;
    const queue = [seed];
    let head = 0;

    while (head < queue.length && isBipartite) {
      const u = queue[head++];
      for (const { to: v, edgeId } of adj.get(u) || []) {
        if (color[v] === undefined) {
          color[v] = 1 - color[u];
          nodeStates[v] = color[v] === 0 ? GraphNodeVisualState.COLOR_A : GraphNodeVisualState.COLOR_B;
          edgeStates[edgeId] = GraphEdgeVisualState.TREE;
          queue.push(v);
          fb.pushFrame({
            message: `Color ${v} as ${color[v] === 0 ? 'Set A' : 'Set B'} (opposite of ${u}).`,
            codeLine: 6,
            nodeStates,
            edgeStates,
            metrics: { coloredCount: Object.keys(color).length },
          });
        } else if (color[v] === color[u]) {
          isBipartite = false;
          conflictEdge = edgeId;
          edgeStates[edgeId] = GraphEdgeVisualState.CONFLICT;
          nodeStates[u] = GraphNodeVisualState.CYCLE;
          nodeStates[v] = GraphNodeVisualState.CYCLE;
          fb.pushFrame({
            message: `Odd-cycle conflict on edge ${u} -- ${v}: both have the same color.`,
            codeLine: 9,
            nodeStates,
            edgeStates,
            metrics: { coloredCount: Object.keys(color).length },
          });
          break;
        }
      }
    }
    if (!isBipartite) break;
  }

  const invariant = isBipartite ? validateBipartiteColoring(graph, color) : { valid: true };
  const summary = {
    algorithm: GraphAlgorithmId.BIPARTITE,
    isBipartite,
    coloring: color,
    conflictEdge,
    invariantValid: invariant.valid,
  };

  fb.pushFrame({
    message: isBipartite
      ? 'Graph is bipartite: valid 2-coloring found.'
      : 'Graph is NOT bipartite: odd cycle detected.',
    codeLine: 12,
    nodeStates,
    edgeStates,
    metrics: { isBipartite: isBipartite ? 1 : 0 },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runUndirectedCycleDetection(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.UNDIRECTED_CYCLE, positions);
  const visited = new Set();
  const nodeStates = {};
  const edgeStates = {};
  let hasCycle = false;
  let cycleEdge = null;

  fb.pushFrame({
    message: 'Running DFS with parent tracking to detect cycles in undirected graph.',
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { visitedCount: 0 },
  });

  function dfs(u, parent) {
    visited.add(u);
    nodeStates[u] = GraphNodeVisualState.CURRENT;
    fb.pushFrame({
      message: `Inspecting vertex ${u} (parent: ${parent ?? 'none'}).`,
      codeLine: 3,
      nodeStates,
      edgeStates,
      metrics: { visitedCount: visited.size },
    });

    for (const { to: v, edgeId } of adj.get(u) || []) {
      if (!visited.has(v)) {
        edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        if (dfs(v, u)) return true;
      } else if (v !== parent) {
        hasCycle = true;
        cycleEdge = { u, v, edgeId };
        edgeStates[edgeId] = GraphEdgeVisualState.BACK;
        nodeStates[u] = GraphNodeVisualState.CYCLE;
        nodeStates[v] = GraphNodeVisualState.CYCLE;
        fb.pushFrame({
          message: `Cycle detected! Back-edge ${u} -- ${v} reaches visited ancestor.`,
          codeLine: 8,
          nodeStates,
          edgeStates,
          metrics: { visitedCount: visited.size },
        });
        return true;
      }
    }
    nodeStates[u] = GraphNodeVisualState.COMPLETED;
    return false;
  }

  for (const v of graph.vertices) {
    if (!visited.has(v)) {
      if (dfs(v, null)) break;
    }
  }

  const summary = {
    algorithm: GraphAlgorithmId.UNDIRECTED_CYCLE,
    hasCycle,
    cycleEdge,
  };

  fb.pushFrame({
    message: hasCycle
      ? `Undirected cycle confirmed via edge ${cycleEdge.u} -- ${cycleEdge.v}.`
      : 'No cycle found: graph is a forest.',
    codeLine: 12,
    nodeStates,
    edgeStates,
    metrics: { hasCycle: hasCycle ? 1 : 0 },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runDirectedCycleDetection(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.DIRECTED_CYCLE, positions);
  const state = {}; // 0=unvisited, 1=visiting, 2=done
  const nodeStates = {};
  const edgeStates = {};
  let hasCycle = false;
  let backEdge = null;

  fb.pushFrame({
    message: 'Running 3-color DFS (White/Gray/Black) to detect directed cycles.',
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { visitedCount: 0 },
  });

  function dfs(u) {
    state[u] = 1;
    nodeStates[u] = GraphNodeVisualState.CURRENT;
    fb.pushFrame({
      message: `Enter ${u} (mark Gray / active on recursion stack).`,
      codeLine: 3,
      nodeStates,
      edgeStates,
      metrics: { activeCount: Object.values(state).filter((s) => s === 1).length },
    });

    for (const { to: v, edgeId } of adj.get(u) || []) {
      if (!state[v]) {
        edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        if (dfs(v)) return true;
      } else if (state[v] === 1) {
        hasCycle = true;
        backEdge = { u, v, edgeId };
        edgeStates[edgeId] = GraphEdgeVisualState.BACK;
        nodeStates[u] = GraphNodeVisualState.CYCLE;
        nodeStates[v] = GraphNodeVisualState.CYCLE;
        fb.pushFrame({
          message: `Directed cycle detected! Back-edge ${u} -> ${v} points to Gray ancestor.`,
          codeLine: 8,
          nodeStates,
          edgeStates,
          metrics: { hasCycle: 1 },
        });
        return true;
      } else {
        edgeStates[edgeId] = GraphEdgeVisualState.EXAMINED;
      }
    }

    state[u] = 2;
    nodeStates[u] = GraphNodeVisualState.COMPLETED;
    return false;
  }

  for (const v of graph.vertices) {
    if (!state[v]) {
      if (dfs(v)) break;
    }
  }

  const summary = {
    algorithm: GraphAlgorithmId.DIRECTED_CYCLE,
    hasCycle,
    backEdge,
  };

  fb.pushFrame({
    message: hasCycle
      ? `Directed cycle confirmed (${backEdge.u} -> ${backEdge.v}).`
      : 'No directed cycles detected: graph is a DAG.',
    codeLine: 12,
    nodeStates,
    edgeStates,
    metrics: { hasCycle: hasCycle ? 1 : 0 },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runTopologicalSortKahn(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.TOPO_KAHN, positions);
  const indegree = Object.fromEntries(graph.vertices.map((v) => [v, 0]));
  for (const e of graph.edges) {
    indegree[e.v] = (indegree[e.v] || 0) + 1;
  }

  const queue = graph.vertices.filter((v) => indegree[v] === 0);
  const order = [];
  const nodeStates = {};
  const edgeStates = {};
  for (const v of queue) nodeStates[v] = GraphNodeVisualState.DISCOVERED;

  fb.pushFrame({
    message: `Initialize Kahn's queue with zero-in-degree vertices: [${queue.join(', ')}].`,
    codeLine: 2,
    nodeStates,
    edgeStates,
    queue,
    order,
    metrics: { processed: 0, total: graph.vertices.length },
  });

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    order.push(u);
    nodeStates[u] = GraphNodeVisualState.COMPLETED;

    fb.pushFrame({
      message: `Pop ${u} (in-degree 0) and append to topological order.`,
      codeLine: 6,
      nodeStates,
      edgeStates,
      queue: queue.slice(head),
      order,
      metrics: { processed: order.length, total: graph.vertices.length },
    });

    for (const { to: v, edgeId } of adj.get(u) || []) {
      edgeStates[edgeId] = GraphEdgeVisualState.EXAMINED;
      indegree[v] -= 1;
      if (indegree[v] === 0) {
        queue.push(v);
        nodeStates[v] = GraphNodeVisualState.DISCOVERED;
      }
    }
  }

  const isDag = order.length === graph.vertices.length;
  const check = isDag ? validateTopologicalOrder(graph, order) : { valid: false };
  const summary = {
    algorithm: GraphAlgorithmId.TOPO_KAHN,
    isDag,
    order,
    invariantValid: check.valid,
  };

  fb.pushFrame({
    message: isDag
      ? `Topological order complete: ${order.join(' -> ')}.`
      : `Cycle detected! Processed only ${order.length}/${graph.vertices.length} vertices.`,
    codeLine: 11,
    nodeStates,
    edgeStates,
    queue: [],
    order,
    metrics: { isDag: isDag ? 1 : 0, processed: order.length },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}

export function runTopologicalSortDfs(graph, positions) {
  const adj = buildAdjacencyList(graph);
  const fb = createGraphFrameBuilder(graph, GraphAlgorithmId.TOPO_DFS, positions);
  const state = {}; // 0=unvisited, 1=visiting, 2=done
  const postOrder = [];
  const nodeStates = {};
  const edgeStates = {};
  let hasCycle = false;

  fb.pushFrame({
    message: 'Running DFS to record finish times for topological ordering.',
    codeLine: 1,
    nodeStates,
    edgeStates,
    metrics: { finished: 0 },
  });

  function dfs(u) {
    state[u] = 1;
    nodeStates[u] = GraphNodeVisualState.CURRENT;
    for (const { to: v, edgeId } of adj.get(u) || []) {
      if (!state[v]) {
        edgeStates[edgeId] = GraphEdgeVisualState.TREE;
        if (dfs(v)) return true;
      } else if (state[v] === 1) {
        hasCycle = true;
        edgeStates[edgeId] = GraphEdgeVisualState.BACK;
        nodeStates[u] = GraphNodeVisualState.CYCLE;
        nodeStates[v] = GraphNodeVisualState.CYCLE;
        return true;
      }
    }
    state[u] = 2;
    postOrder.push(u);
    nodeStates[u] = GraphNodeVisualState.COMPLETED;
    fb.pushFrame({
      message: `Finish ${u}; push to topological stack.`,
      codeLine: 8,
      nodeStates,
      edgeStates,
      order: [...postOrder].reverse(),
      metrics: { finished: postOrder.length },
    });
    return false;
  }

  for (const v of graph.vertices) {
    if (!state[v]) {
      if (dfs(v)) break;
    }
  }

  const order = hasCycle ? [] : [...postOrder].reverse();
  const isDag = !hasCycle && order.length === graph.vertices.length;
  const check = isDag ? validateTopologicalOrder(graph, order) : { valid: false };
  const summary = {
    algorithm: GraphAlgorithmId.TOPO_DFS,
    isDag,
    order,
    invariantValid: check.valid,
  };

  fb.pushFrame({
    message: isDag
      ? `DFS topological sort complete: ${order.join(' -> ')}.`
      : 'Cycle detected: topological sort does not exist for cyclic graphs.',
    codeLine: 12,
    nodeStates,
    edgeStates,
    order,
    metrics: { isDag: isDag ? 1 : 0 },
    summary,
  });

  return { frames: fb.getFrames(), summary };
}
