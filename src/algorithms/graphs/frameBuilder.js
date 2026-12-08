/**
 * @file frameBuilder.js
 * Deterministic Graph Visualization Frame Builder.
 */

import { GRAPH_LIMITS } from './contracts.js';

export function createGraphFrameBuilder(graph, algorithmId, positions) {
  const frames = [];

  function pushFrame({
    message,
    codeLine = 0,
    nodeStates = {},
    edgeStates = {},
    distances = null,
    parents = null,
    queue = null,
    stack = null,
    order = null,
    matrix = null,
    dsuParent = null,
    dsuRank = null,
    metrics = {},
    summary = null,
  }) {
    if (frames.length >= GRAPH_LIMITS.MAX_FRAMES_PER_OP) return;
    frames.push({
      step: frames.length,
      algorithmId,
      message,
      codeLine,
      snapshot: {
        kind: 'graph',
        vertices: [...graph.vertices],
        edges: graph.edges.map((e) => ({ ...e })),
        directed: graph.directed,
        weighted: graph.weighted,
        positions,
        nodeStates: { ...nodeStates },
        edgeStates: { ...edgeStates },
        distances: distances ? { ...distances } : null,
        parents: parents ? { ...parents } : null,
        queue: queue ? [...queue] : null,
        stack: stack ? [...stack] : null,
        order: order ? [...order] : null,
        matrix: matrix ? matrix.map((row) => [...row]) : null,
        dsuParent: dsuParent ? { ...dsuParent } : null,
        dsuRank: dsuRank ? { ...dsuRank } : null,
      },
      metrics: { ...metrics },
      summary,
    });
  }

  return {
    pushFrame,
    getFrames: () => frames,
  };
}
