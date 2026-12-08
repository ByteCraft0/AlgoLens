import java.util.*;

public class TarjanScc {
    private static void dfs(int u, List<List<Integer>> adj, int[] state, int[] disc, int[] low,
                            boolean[] onStack, Deque<Integer> st, int[] comp) {
        disc[u] = low[u] = ++state[0];
        st.push(u);
        onStack[u] = true;
        for (int v : adj.get(u)) {
            if (disc[v] == 0) {
                dfs(v, adj, state, disc, low, onStack, st, comp);
                low[u] = Math.min(low[u], low[v]);
            } else if (onStack[v]) {
                low[u] = Math.min(low[u], disc[v]);
            }
        }
        if (low[u] == disc[u]) {
            while (!st.isEmpty()) {
                int w = st.pop();
                onStack[w] = false;
                comp[w] = state[1];
                if (w == u) break;
            }
            state[1]++;
        }
    }

    public static int scc(int n, int[][] edges, int[] outComp) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            adj.add(new ArrayList<>());
            outComp[i] = -1;
        }
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        int[] disc = new int[n];
        int[] low = new int[n];
        boolean[] onStack = new boolean[n];
        Deque<Integer> st = new ArrayDeque<>();
        int[] state = new int[2]; // [timer, sccCount]
        for (int i = 0; i < n; i++) {
            if (disc[i] == 0) dfs(i, adj, state, disc, low, onStack, st, outComp);
        }
        return state[1];
    }
}
