import java.util.*;

public class ArticulationPoints {
    private static void dfs(int u, int parent, List<List<Integer>> adj, int[] timer,
                            int[] disc, int[] low, boolean[] isAp) {
        disc[u] = low[u] = ++timer[0];
        int children = 0;
        for (int v : adj.get(u)) {
            if (v == parent) continue;
            if (disc[v] == 0) {
                children++;
                dfs(v, u, adj, timer, disc, low, isAp);
                low[u] = Math.min(low[u], low[v]);
                if ((parent == -1 && children > 1) || (parent != -1 && low[v] >= disc[u])) {
                    isAp[u] = true;
                }
            } else {
                low[u] = Math.min(low[u], disc[v]);
            }
        }
    }

    public static int[] findArticulationPoints(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int[] disc = new int[n];
        int[] low = new int[n];
        boolean[] isAp = new boolean[n];
        int[] timer = new int[1];
        for (int i = 0; i < n; i++) if (disc[i] == 0) dfs(i, -1, adj, timer, disc, low, isAp);
        List<Integer> res = new ArrayList<>();
        for (int i = 0; i < n; i++) if (isAp[i]) res.add(i);
        return res.stream().mapToInt(Integer::intValue).toArray();
    }
}
