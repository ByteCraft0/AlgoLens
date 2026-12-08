import { describe, expect, it } from 'vitest';
import { GraphAlgorithmId, checkAlgorithmCompatibility } from '../algorithms/graphs/contracts.js';
import {
  createGraph,
  createPresetGraph,
  addVertexToGraph,
  removeVertexFromGraph,
  addEdgeToGraph,
  removeEdgeFromGraph,
  parseGraphText,
} from '../algorithms/graphs/graphModel.js';
import { runGraphAlgorithm } from '../algorithms/graphs/operations.js';
import {
  validateBipartiteColoring,
  validateSpanningTreeEdges,
  validateTopologicalOrder,
} from '../algorithms/graphs/invariants.js';

describe('Phase 05 Graph Model & Compatibility', () => {
  it('supports vertex/edge CRUD and text parsing', () => {
    let g = createGraph({ vertices: ['A', 'B'], edges: [{ u: 'A', v: 'B', weight: 5 }], directed: false, weighted: true });
    expect(g.vertices).toEqual(['A', 'B']);
    expect(g.edges).toHaveLength(1);

    const addedV = addVertexToGraph(g, 'C');
    expect(addedV.error).toBeNull();
    g = addedV.graph;

    const addedE = addEdgeToGraph(g, 'B', 'C', 7);
    expect(addedE.error).toBeNull();
    g = addedE.graph;
    expect(g.edges).toHaveLength(2);

    g = removeEdgeFromGraph(g, g.edges[0].id);
    expect(g.edges).toHaveLength(1);

    g = removeVertexFromGraph(g, 'B');
    expect(g.vertices).toEqual(['A', 'C']);
    expect(g.edges).toHaveLength(0);

    const parsed = parseGraphText('X, Y, Z', 'X Y 4\nY Z -2', { directed: true, weighted: true });
    expect(parsed.vertices).toEqual(['X', 'Y', 'Z']);
    expect(parsed.edges).toHaveLength(2);
    expect(parsed.edges[1].weight).toBe(-2);
  });

  it('enforces directed/undirected and negative-weight compatibility rules', () => {
    const undirected = createPresetGraph('undirected-unweighted');
    expect(checkAlgorithmCompatibility(GraphAlgorithmId.TOPO_KAHN, undirected).compatible).toBe(false);
    expect(checkAlgorithmCompatibility(GraphAlgorithmId.DIJKSTRA, undirected).compatible).toBe(true);

    const negGraph = createPresetGraph('negative-cycle');
    expect(checkAlgorithmCompatibility(GraphAlgorithmId.DIJKSTRA, negGraph).compatible).toBe(false);
    expect(checkAlgorithmCompatibility(GraphAlgorithmId.BELLMAN_FORD, negGraph).compatible).toBe(true);
    expect(checkAlgorithmCompatibility(GraphAlgorithmId.PRIM, negGraph).compatible).toBe(false);
  });
});

describe('Phase 05 Graph Algorithm Engines (All 20 Algorithms)', () => {
  it('BFS & DFS cover all reachable vertices with valid discovery order', () => {
    const g = createPresetGraph('undirected-unweighted');
    const bfs = runGraphAlgorithm(GraphAlgorithmId.BFS, g, { source: 'A' });
    expect(bfs.compatible).toBe(true);
    expect(bfs.summary.order[0]).toBe('A');
    expect(bfs.summary.visitedCount).toBe(7);
    expect(bfs.summary.distances.D).toBe(2);
    expect(bfs.summary.distances.F).toBe(4);

    const dfs = runGraphAlgorithm(GraphAlgorithmId.DFS, g, { source: 'A' });
    expect(dfs.summary.order[0]).toBe('A');
    expect(dfs.summary.visitedCount).toBe(7);
    expect(dfs.summary.finishOrder).toHaveLength(7);
  });

  it('Connected Components & Bipartite Checking verify structural properties', () => {
    const disconnected = createGraph({
      vertices: ['A', 'B', 'C', 'D', 'E'],
      edges: [
        { u: 'A', v: 'B' },
        { u: 'C', v: 'D' },
      ],
    });
    const cc = runGraphAlgorithm(GraphAlgorithmId.CONNECTED_COMPONENTS, disconnected);
    expect(cc.summary.componentCount).toBe(3);

    const bip = createPresetGraph('bipartite-network');
    const bipRes = runGraphAlgorithm(GraphAlgorithmId.BIPARTITE, bip);
    expect(bipRes.summary.isBipartite).toBe(true);
    expect(validateBipartiteColoring(bip, bipRes.summary.coloring).valid).toBe(true);

    const oddCycle = createGraph({
      vertices: ['A', 'B', 'C'],
      edges: [
        { u: 'A', v: 'B' },
        { u: 'B', v: 'C' },
        { u: 'C', v: 'A' },
      ],
    });
    const nonBip = runGraphAlgorithm(GraphAlgorithmId.BIPARTITE, oddCycle);
    expect(nonBip.summary.isBipartite).toBe(false);
  });

  it('Undirected & Directed cycle detection work on cyclic and acyclic graphs', () => {
    const tree = createGraph({
      vertices: ['A', 'B', 'C'],
      edges: [
        { u: 'A', v: 'B' },
        { u: 'B', v: 'C' },
      ],
    });
    expect(runGraphAlgorithm(GraphAlgorithmId.UNDIRECTED_CYCLE, tree).summary.hasCycle).toBe(false);

    const cyclicUndir = createPresetGraph('undirected-unweighted');
    expect(runGraphAlgorithm(GraphAlgorithmId.UNDIRECTED_CYCLE, cyclicUndir).summary.hasCycle).toBe(true);

    const dag = createPresetGraph('dag-weighted');
    expect(runGraphAlgorithm(GraphAlgorithmId.DIRECTED_CYCLE, dag).summary.hasCycle).toBe(false);

    const cyclicDir = createPresetGraph('directed-scc');
    expect(runGraphAlgorithm(GraphAlgorithmId.DIRECTED_CYCLE, cyclicDir).summary.hasCycle).toBe(true);
  });

  it('Topological Sort (Kahn & DFS) produce valid topological orders and reject cycles', () => {
    const dag = createPresetGraph('dag-weighted');
    const kahn = runGraphAlgorithm(GraphAlgorithmId.TOPO_KAHN, dag);
    expect(kahn.summary.isDag).toBe(true);
    expect(validateTopologicalOrder(dag, kahn.summary.order).valid).toBe(true);

    const topoDfs = runGraphAlgorithm(GraphAlgorithmId.TOPO_DFS, dag);
    expect(topoDfs.summary.isDag).toBe(true);
    expect(validateTopologicalOrder(dag, topoDfs.summary.order).valid).toBe(true);

    const cyclic = createPresetGraph('directed-scc');
    expect(runGraphAlgorithm(GraphAlgorithmId.TOPO_KAHN, cyclic).summary.isDag).toBe(false);
    expect(runGraphAlgorithm(GraphAlgorithmId.TOPO_DFS, cyclic).summary.isDag).toBe(false);
  });

  it('Shortest paths (Unweighted, Dijkstra, Bellman-Ford, Floyd-Warshall, DAG SP) match reference values', () => {
    const unw = createPresetGraph('undirected-unweighted');
    const uwsp = runGraphAlgorithm(GraphAlgorithmId.UNWEIGHTED_SP, unw, { source: 'A' });
    expect(uwsp.summary.distances.E).toBe(3);

    const weighted = createPresetGraph('weighted-undirected');
    const dijk = runGraphAlgorithm(GraphAlgorithmId.DIJKSTRA, weighted, { source: 'A' });
    expect(dijk.summary.distances).toEqual({ A: 0, B: 3, C: 2, D: 8, E: 10, F: 13 });

    const bfOk = runGraphAlgorithm(GraphAlgorithmId.BELLMAN_FORD, weighted, { source: 'A' });
    expect(bfOk.summary.hasNegativeCycle).toBe(false);
    expect(bfOk.summary.distances).toEqual(dijk.summary.distances);

    const neg = createPresetGraph('negative-cycle');
    const bfNeg = runGraphAlgorithm(GraphAlgorithmId.BELLMAN_FORD, neg, { source: 'A' });
    expect(bfNeg.summary.hasNegativeCycle).toBe(true);

    const fw = runGraphAlgorithm(GraphAlgorithmId.FLOYD_WARSHALL, weighted);
    expect(fw.summary.hasNegativeCycle).toBe(false);
    // A (0) -> F (5) is 13
    expect(fw.summary.matrix[0][5]).toBe(13);

    const dag = createPresetGraph('dag-weighted');
    const dagSp = runGraphAlgorithm(GraphAlgorithmId.DAG_SP, dag, { source: 'A' });
    expect(dagSp.summary.isDag).toBe(true);
    expect(dagSp.summary.distances.F).toBe(5);
  });

  it('MST (Prim, Kruskal), SCC (Kosaraju, Tarjan), Bridges, Articulation Points, and DSU', () => {
    const weighted = createPresetGraph('weighted-undirected');
    const prim = runGraphAlgorithm(GraphAlgorithmId.PRIM, weighted, { source: 'A' });
    const kruskal = runGraphAlgorithm(GraphAlgorithmId.KRUSKAL, weighted);
    expect(prim.summary.totalWeight).toBe(13);
    expect(kruskal.summary.totalWeight).toBe(13);
    expect(validateSpanningTreeEdges(weighted, prim.summary.mstEdges).valid).toBe(true);
    expect(validateSpanningTreeEdges(weighted, kruskal.summary.mstEdges).valid).toBe(true);

    const dirScc = createPresetGraph('directed-scc');
    const kos = runGraphAlgorithm(GraphAlgorithmId.KOSARAJU, dirScc);
    const tar = runGraphAlgorithm(GraphAlgorithmId.TARJAN_SCC, dirScc);
    expect(kos.summary.sccCount).toBe(3);
    expect(tar.summary.sccCount).toBe(3);

    const undir = createPresetGraph('undirected-unweighted');
    const bridges = runGraphAlgorithm(GraphAlgorithmId.BRIDGES, undir);
    expect(bridges.summary.bridgeCount).toBe(1);
    expect([bridges.summary.bridges[0].u, bridges.summary.bridges[0].v].sort()).toEqual(['D', 'E']);

    const aps = runGraphAlgorithm(GraphAlgorithmId.ARTICULATION_POINTS, undir);
    expect(aps.summary.articulationPoints.sort()).toEqual(['D', 'E']);

    const dsu = runGraphAlgorithm(GraphAlgorithmId.DSU, undir);
    expect(dsu.summary.componentCount).toBe(1);
  });

  it('handles unreachable negative cycles in Bellman-Ford, self-loops, duplicate edges, and reciprocal edge geometry', async () => {
    const { computeEdgeGeometry } = await import('../algorithms/graphs/layoutEngine.js');

    // Unreachable negative cycle: A -> B (1), C <-> D (-5)
    const unreachableNeg = createGraph({
      vertices: ['A', 'B', 'C', 'D'],
      edges: [
        { u: 'A', v: 'B', weight: 1 },
        { u: 'C', v: 'D', weight: -2 },
        { u: 'D', v: 'C', weight: -3 },
      ],
      directed: true,
      weighted: true,
    });
    const bf = runGraphAlgorithm(GraphAlgorithmId.BELLMAN_FORD, unreachableNeg, { source: 'A' });
    expect(bf.summary.hasNegativeCycle).toBe(false);
    expect(bf.summary.distances.B).toBe(1);
    expect(bf.summary.distances.C).toBe(Infinity);

    // Self-loop disallowed in undirected, allowed in directed; duplicate edges deduplicated
    const undirLoop = createGraph({
      vertices: ['A', 'B'],
      edges: [
        { u: 'A', v: 'A' },
        { u: 'A', v: 'B' },
        { u: 'B', v: 'A' },
      ],
      directed: false,
    });
    expect(undirLoop.edges).toHaveLength(1);

    const dirLoop = createGraph({
      vertices: ['A', 'B'],
      edges: [
        { u: 'A', v: 'A', weight: -1 },
        { u: 'A', v: 'B', weight: 2 },
        { u: 'B', v: 'A', weight: 3 },
      ],
      directed: true,
      weighted: true,
    });
    expect(dirLoop.edges).toHaveLength(3);
    const fwNeg = runGraphAlgorithm(GraphAlgorithmId.FLOYD_WARSHALL, dirLoop);
    expect(fwNeg.summary.hasNegativeCycle).toBe(true);
    expect(fwNeg.summary.matrix[0][0]).toBeLessThan(0);

    // Reciprocal directed-edge & self-loop geometry
    const curved = computeEdgeGeometry({ x: 100, y: 100 }, { x: 200, y: 100 }, { directed: true, reverseExists: true });
    expect(curved.path).toContain('Q ');
    const loopGeom = computeEdgeGeometry({ x: 100, y: 100 }, { x: 100, y: 100 }, { directed: true, selfLoop: true });
    expect(loopGeom.path).toContain('C ');
  });
});
