# AlgoLens Phase 05 — Graph Architecture (`v4.0.0`)

## 1. Shared Graph Model & Layout Engine
- **`src/algorithms/graphs/contracts.js`**: Defines `GRAPH_LIMITS`, `GraphNodeVisualState`, `GraphEdgeVisualState`, `GraphAlgorithmId` (20 entries), `GRAPH_ALGORITHM_REQUIREMENTS`, and `checkAlgorithmCompatibility(algorithmId, graph)`.
- **`src/algorithms/graphs/graphModel.js`**: Immutable graph model (`createGraph`), deterministic neighbor-sorted adjacency list builder (`buildAdjacencyList`), vertex/edge CRUD, edge-list/vertex-list parser (`parseGraphText`), and `GRAPH_PRESETS` (`undirected-unweighted`, `bipartite-network`, `weighted-undirected`, `dag-weighted`, `directed-scc`, `negative-cycle`).
- **`src/algorithms/graphs/layoutEngine.js`**: Deterministic `circular`, `force`, `layered`, `grid`, and `manual` layouts inside `820x460` SVG coordinates, plus curved parallel edge & self-loop geometry (`computeEdgeGeometry`).

## 2. Algorithm Engines & Invariants
- **`src/algorithms/graphs/traversalOps.js`**: `runBfs`, `runDfs`, `runConnectedComponents`, `runBipartiteCheck`, `runUndirectedCycleDetection`, `runDirectedCycleDetection`, `runTopologicalSortKahn`, `runTopologicalSortDfs`.
- **`src/algorithms/graphs/shortestPathOps.js`**: `runUnweightedShortestPath`, `runDijkstra`, `runBellmanFord`, `runFloydWarshall`, `runDagShortestPath`.
- **`src/algorithms/graphs/advancedGraphOps.js`**: `runPrim`, `runKruskal`, `runKosaraju`, `runTarjanScc`, `runBridges`, `runArticulationPoints`, `runDisjointSetUnion`.
- **`src/algorithms/graphs/invariants.js`**: Runtime & test validators for topological edge-order, bipartite 2-coloring, and spanning-tree acyclicity/total weight.

## 3. Unified Graph Studio & Native Libraries
- **`src/context/GraphStudioContext.jsx`**: Lightweight session provider preserving the active graph across algorithm switches without pulling graph engines into the main bundle.
- **`src/components/visualizers/GraphStudioVisualizer.jsx`**: Interactive SVG canvas with drag, zoom, pan, fit-to-view, animated node/edge states, and auxiliary Queue/Stack/Distance/Matrix/DSU panels.
- **Standalone Libraries (`libraries/{c,cpp,python,javascript,java}/`)**: 100 new public curriculum APIs (`algolens_<stem>` in C99, `algolens::graphs::<stem>` in C++17, `algolens.graphs.<stem>` in Python 3, ESM exports in `libraries/javascript/src/graphs.js`, and `org.algolens.graphs.GraphAlgorithms` in Java 17) backed by `scripts/graph-fixtures.py`.
