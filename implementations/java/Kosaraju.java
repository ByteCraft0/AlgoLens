import java.util.*;

public class Kosaraju {
    private static void dfs1(int u, List<List<Integer>> adj, boolean[] vis, Deque<Integer> st) {
        vis[u] = true;
        for (int v : adj.get(u)) if (!vis[v]) dfs1(v, adj, vis, st);
        st.push(u);
    }

    private static void dfs2(int u, int cid, List<List<Integer>> rev, int[] comp) {
        comp[u] = cid;
        for (int v : rev.get(u)) if (comp[v] == -1) dfs2(v, cid, rev, comp);
    }

    public static int scc(int n, int[][] edges, int[] outComp) {
        List<List<Integer>> adj = new ArrayList<>();
        List<List<Integer>> rev = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            adj.add(new ArrayList<>());
            rev.add(new ArrayList<>());
            outComp[i] = -1;
        }
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            rev.get(e[1]).add(e[0]);
        }
        boolean[] vis = new boolean[n];
        Deque<Integer> st = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (!vis[i]) dfs1(i, adj, vis, st);
        int count = 0;
        while (!st.isEmpty()) {
            int u = st.pop();
            if (outComp[u] == -1) dfs2(u, count++, rev, outComp);
        }
        return count;
    }
}
