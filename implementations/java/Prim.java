import java.util.*;

public class Prim {
    public static int mstWeight(int n, int[][] edges, int source) {
        if (n <= 0) return 0;
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(new int[]{e[1], e[2]});
            if (e[0] != e[1]) adj.get(e[1]).add(new int[]{e[0], e[2]});
        }
        boolean[] inMst = new boolean[n];
        PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(a -> a[0]));
        pq.add(new int[]{0, source});
        int total = 0;
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            int w = cur[0], u = cur[1];
            if (inMst[u]) continue;
            inMst[u] = true;
            total += w;
            for (int[] e : adj.get(u)) {
                if (!inMst[e[0]]) pq.add(new int[]{e[1], e[0]});
            }
        }
        return total;
    }
}
