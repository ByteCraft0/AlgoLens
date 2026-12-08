import java.util.*;

public class ConnectedComponents {
    private static void dfs(int u, int cid, List<List<Integer>> adj, int[] comp) {
        comp[u] = cid;
        for (int v : adj.get(u)) {
            if (comp[v] == -1) dfs(v, cid, adj, comp);
        }
    }

    public static int countComponents(int n, int[][] edges, int[] outComp) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            adj.add(new ArrayList<>());
            outComp[i] = -1;
        }
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int count = 0;
        for (int i = 0; i < n; i++) {
            if (outComp[i] == -1) dfs(i, count++, adj, outComp);
        }
        return count;
    }
}
