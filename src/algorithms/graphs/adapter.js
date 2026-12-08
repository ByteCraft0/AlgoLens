/**
 * @file adapter.js
 * Source-loader adapter for Phase 05 Graph Algorithms (scoped brace-expanded import.meta.glob).
 */

import { GRAPH_INDEX } from './graphIndex.js';

const C_FILES = import.meta.glob(
  '/implementations/c/{graph_bfs,graph_dfs,connected_components,bipartite_graph_checking,undirected_cycle_detection,directed_cycle_detection,topological_sort_kahn,topological_sort_dfs,unweighted_shortest_path,dijkstra,bellman_ford,floyd_warshall,dag_shortest_path,prim,kruskal,kosaraju,tarjan_scc,graph_bridges,articulation_points,disjoint_set_union}.c',
  { query: '?raw', import: 'default' }
);

const CPP_FILES = import.meta.glob(
  '/implementations/cpp/{graph_bfs,graph_dfs,connected_components,bipartite_graph_checking,undirected_cycle_detection,directed_cycle_detection,topological_sort_kahn,topological_sort_dfs,unweighted_shortest_path,dijkstra,bellman_ford,floyd_warshall,dag_shortest_path,prim,kruskal,kosaraju,tarjan_scc,graph_bridges,articulation_points,disjoint_set_union}.cpp',
  { query: '?raw', import: 'default' }
);

const PY_FILES = import.meta.glob(
  '/implementations/python/{graph_bfs,graph_dfs,connected_components,bipartite_graph_checking,undirected_cycle_detection,directed_cycle_detection,topological_sort_kahn,topological_sort_dfs,unweighted_shortest_path,dijkstra,bellman_ford,floyd_warshall,dag_shortest_path,prim,kruskal,kosaraju,tarjan_scc,graph_bridges,articulation_points,disjoint_set_union}.py',
  { query: '?raw', import: 'default' }
);

const JS_FILES = import.meta.glob(
  '/implementations/javascript/{graph_bfs,graph_dfs,connected_components,bipartite_graph_checking,undirected_cycle_detection,directed_cycle_detection,topological_sort_kahn,topological_sort_dfs,unweighted_shortest_path,dijkstra,bellman_ford,floyd_warshall,dag_shortest_path,prim,kruskal,kosaraju,tarjan_scc,graph_bridges,articulation_points,disjoint_set_union}.js',
  { query: '?raw', import: 'default' }
);

const JAVA_FILES = import.meta.glob(
  '/implementations/java/{GraphBfs,GraphDfs,ConnectedComponents,BipartiteGraphChecking,UndirectedCycleDetection,DirectedCycleDetection,TopologicalSortKahn,TopologicalSortDfs,UnweightedShortestPath,Dijkstra,BellmanFord,FloydWarshall,DagShortestPath,Prim,Kruskal,Kosaraju,TarjanScc,GraphBridges,ArticulationPoints,DisjointSetUnion}.java',
  { query: '?raw', import: 'default' }
);

export function createGraphAdapter(id) {
  const entry = GRAPH_INDEX.find((item) => item.id === id);
  if (!entry) return null;

  return {
    ...entry,
    hasInteractiveStudio: true,
    workspaceRoute: `/workspace/graphs/${entry.id}`,
    async loadSources() {
      const [c, cpp, python, javascript, java] = await Promise.all([
        C_FILES[`/implementations/c/${entry.stem}.c`]?.() ?? '',
        CPP_FILES[`/implementations/cpp/${entry.stem}.cpp`]?.() ?? '',
        PY_FILES[`/implementations/python/${entry.stem}.py`]?.() ?? '',
        JS_FILES[`/implementations/javascript/${entry.stem}.js`]?.() ?? '',
        JAVA_FILES[`/implementations/java/${entry.javaClass}.java`]?.() ?? '',
      ]);
      return { c, cpp, python, javascript, java };
    },
  };
}

export async function loadGraphAdapter(id) {
  const base = createGraphAdapter(id);
  if (!base) return null;
  const code = await base.loadSources();
  return {
    ...base,
    code,
  };
}
