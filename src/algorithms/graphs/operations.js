/**
 * @file operations.js
 * Unified Graph Algorithm Dispatcher & Compatibility Guard.
 */

import { GraphAlgorithmId, checkAlgorithmCompatibility } from './contracts.js';
import { computeGraphLayout } from './layoutEngine.js';
import {
  runBfs,
  runDfs,
  runConnectedComponents,
  runBipartiteCheck,
  runUndirectedCycleDetection,
  runDirectedCycleDetection,
  runTopologicalSortKahn,
  runTopologicalSortDfs,
} from './traversalOps.js';
import {
  runUnweightedShortestPath,
  runDijkstra,
  runBellmanFord,
  runFloydWarshall,
  runDagShortestPath,
} from './shortestPathOps.js';
import {
  runPrim,
  runKruskal,
  runKosaraju,
  runTarjanScc,
  runBridges,
  runArticulationPoints,
  runDisjointSetUnion,
} from './advancedGraphOps.js';

export function runGraphAlgorithm(algorithmId, graph, { source } = {}) {
  const compatibility = checkAlgorithmCompatibility(algorithmId, graph);
  if (!compatibility.compatible) {
    return {
      compatible: false,
      reason: compatibility.reason,
      frames: [],
      summary: null,
    };
  }

  const positions = computeGraphLayout(graph, graph.layoutMode);
  const start = graph.vertices.includes(source) ? source : graph.vertices[0];

  let result;
  switch (algorithmId) {
    case GraphAlgorithmId.BFS:
      result = runBfs(graph, start, positions);
      break;
    case GraphAlgorithmId.DFS:
      result = runDfs(graph, start, positions);
      break;
    case GraphAlgorithmId.CONNECTED_COMPONENTS:
      result = runConnectedComponents(graph, positions);
      break;
    case GraphAlgorithmId.BIPARTITE:
      result = runBipartiteCheck(graph, positions);
      break;
    case GraphAlgorithmId.UNDIRECTED_CYCLE:
      result = runUndirectedCycleDetection(graph, positions);
      break;
    case GraphAlgorithmId.DIRECTED_CYCLE:
      result = runDirectedCycleDetection(graph, positions);
      break;
    case GraphAlgorithmId.TOPO_KAHN:
      result = runTopologicalSortKahn(graph, positions);
      break;
    case GraphAlgorithmId.TOPO_DFS:
      result = runTopologicalSortDfs(graph, positions);
      break;
    case GraphAlgorithmId.UNWEIGHTED_SP:
      result = runUnweightedShortestPath(graph, start, positions);
      break;
    case GraphAlgorithmId.DIJKSTRA:
      result = runDijkstra(graph, start, positions);
      break;
    case GraphAlgorithmId.BELLMAN_FORD:
      result = runBellmanFord(graph, start, positions);
      break;
    case GraphAlgorithmId.FLOYD_WARSHALL:
      result = runFloydWarshall(graph, positions);
      break;
    case GraphAlgorithmId.DAG_SP:
      result = runDagShortestPath(graph, start, positions);
      break;
    case GraphAlgorithmId.PRIM:
      result = runPrim(graph, start, positions);
      break;
    case GraphAlgorithmId.KRUSKAL:
      result = runKruskal(graph, positions);
      break;
    case GraphAlgorithmId.KOSARAJU:
      result = runKosaraju(graph, positions);
      break;
    case GraphAlgorithmId.TARJAN_SCC:
      result = runTarjanScc(graph, positions);
      break;
    case GraphAlgorithmId.BRIDGES:
      result = runBridges(graph, positions);
      break;
    case GraphAlgorithmId.ARTICULATION_POINTS:
      result = runArticulationPoints(graph, positions);
      break;
    case GraphAlgorithmId.DSU:
      result = runDisjointSetUnion(graph, positions);
      break;
    default:
      return {
        compatible: false,
        reason: `Unsupported graph algorithm: ${algorithmId}`,
        frames: [],
        summary: null,
      };
  }

  return {
    compatible: true,
    reason: null,
    frames: result.frames,
    summary: result.summary,
  };
}
