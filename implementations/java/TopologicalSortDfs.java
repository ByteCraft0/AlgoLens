import java.util.*;

public class TopologicalSortDfs {
    private static boolean dfs(int u, List<List<Integer>> adj, int[] state, List<Integer> post) {
        state[u] = 1;
        for (int v : adj.get(u)) {
            if (state[v] == 1) return false;
            if (state[v] == 0 && !dfs(v, adj, state, post)) return false;
        }
        state[u] = 2;
        post.add(u);
        return true;
    }

    public static int[] sort(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        int[] state = new int[n];
        List<Integer> post = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            if (state[i] == 0 && !dfs(i, adj, state, post)) return new int[0];
        }
        Collections.reverse(post);
        return post.stream().mapToInt(Integer::intValue).toArray();
    }
}
