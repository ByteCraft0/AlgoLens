package org.algolens.graphs;

import java.util.List;
import org.algolens.internal.graphs.*;

public final class GraphAlgorithms {
    private GraphAlgorithms() {}

    public static int[] graphBfs(int n, int[][] edges, boolean directed, int source) {
        return GraphBfs.bfs(n, edges, directed, source);
    }

    public static int[] graphDfs(int n, int[][] edges, boolean directed, int source) {
        return GraphDfs.dfs(n, edges, directed, source);
    }

    public static int connectedComponents(int n, int[][] edges, int[] outComp) {
        return ConnectedComponents.countComponents(n, edges, outComp);
    }

    public static boolean bipartiteGraphChecking(int n, int[][] edges) {
        return BipartiteGraphChecking.isBipartite(n, edges);
    }

    public static boolean undirectedCycleDetection(int n, int[][] edges) {
        return UndirectedCycleDetection.hasCycle(n, edges);
    }

    public static boolean directedCycleDetection(int n, int[][] edges) {
        return DirectedCycleDetection.hasCycle(n, edges);
    }

    public static int[] topologicalSortKahn(int n, int[][] edges) {
        return TopologicalSortKahn.sort(n, edges);
    }

    public static int[] topologicalSortDfs(int n, int[][] edges) {
        return TopologicalSortDfs.sort(n, edges);
    }

    public static int[] unweightedShortestPath(int n, int[][] edges, boolean directed, int source) {
        return UnweightedShortestPath.shortestPath(n, edges, directed, source);
    }

    public static int[] dijkstra(int n, int[][] edges, boolean directed, int source) {
        return Dijkstra.shortestPath(n, edges, directed, source);
    }

    public static boolean bellmanFord(int n, int[][] edges, boolean directed, int source, int[] dist) {
        return BellmanFord.shortestPath(n, edges, directed, source, dist);
    }

    public static int[][] floydWarshall(int n, int[][] edges, boolean directed) {
        return FloydWarshall.allPairsShortestPath(n, edges, directed);
    }

    public static int[] dagShortestPath(int n, int[][] edges, int source) {
        return DagShortestPath.shortestPath(n, edges, source);
    }

    public static int prim(int n, int[][] edges, int source) {
        return Prim.mstWeight(n, edges, source);
    }

    public static int kruskal(int n, int[][] edges) {
        return Kruskal.mstWeight(n, edges);
    }

    public static int kosaraju(int n, int[][] edges, int[] outComp) {
        return Kosaraju.scc(n, edges, outComp);
    }

    public static int tarjanScc(int n, int[][] edges, int[] outComp) {
        return TarjanScc.scc(n, edges, outComp);
    }

    public static List<int[]> graphBridges(int n, int[][] edges) {
        return GraphBridges.findBridges(n, edges);
    }

    public static int[] articulationPoints(int n, int[][] edges) {
        return ArticulationPoints.findArticulationPoints(n, edges);
    }

    public static int disjointSetUnion(int n, int[][] edges) {
        DisjointSetUnion dsu = new DisjointSetUnion(n);
        for (int[] e : edges) {
            dsu.union(e[0], e[1]);
        }
        return dsu.getComponents();
    }
}
