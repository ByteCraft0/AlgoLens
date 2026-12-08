import java.util.*;

public class GraphBridges {
    private static void dfs(int u, int parent, List<List<Integer>> adj, int[] timer,
                            int[] disc, int[] low, List<int[]> bridges) {
        disc[u] = low[u] = ++timer[0];
        for (int v : adj.get(u)) {
            if (v == parent) continue;
            if (disc[v] == 0) {
                dfs(v, u, adj, timer, disc, low, bridges);
                low[u] = Math.min(low[u], low[v]);
                if (low[v] > disc[u]) bridges.add(new int[]{u, v});
            } else {
                low[u] = Math.min(low[u], disc[v]);
            }
        }
    }

    public static List<int[]> findBridges(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int[] disc = new int[n];
        int[] low = new int[n];
        int[] timer = new int[1];
        List<int[]> bridges = new ArrayList<>();
        for (int i = 0; i < n; i++) if (disc[i] == 0) dfs(i, -1, adj, timer, disc, low, bridges);
        return bridges;
    }
}
