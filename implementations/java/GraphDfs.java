import java.util.*;

public class GraphDfs {
    private static void dfsVisit(int u, List<List<Integer>> adj, boolean[] vis, List<Integer> order) {
        vis[u] = true;
        order.add(u);
        for (int v : adj.get(u)) {
            if (!vis[v]) dfsVisit(v, adj, vis, order);
        }
    }

    public static int[] dfs(int n, int[][] edges, boolean directed, int source) {
        if (n <= 0 || source < 0 || source >= n) return new int[0];
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            if (!directed && e[0] != e[1]) adj.get(e[1]).add(e[0]);
        }
        boolean[] vis = new boolean[n];
        List<Integer> order = new ArrayList<>();
        dfsVisit(source, adj, vis, order);
        return order.stream().mapToInt(Integer::intValue).toArray();
    }
}
