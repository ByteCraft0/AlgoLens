import java.util.*;

public class BellmanFord {
    public static boolean shortestPath(int n, int[][] edges, boolean directed, int source, int[] dist) {
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[source] = 0;
        for (int pass = 0; pass < n - 1; pass++) {
            boolean changed = false;
            for (int[] e : edges) {
                int u = e[0], v = e[1], w = e[2];
                if (dist[u] != Integer.MAX_VALUE && dist[u] + w < dist[v]) {
                    dist[v] = dist[u] + w;
                    changed = true;
                }
                if (!directed && dist[v] != Integer.MAX_VALUE && dist[v] + w < dist[u]) {
                    dist[u] = dist[v] + w;
                    changed = true;
                }
            }
            if (!changed) break;
        }
        for (int[] e : edges) {
            int u = e[0], v = e[1], w = e[2];
            if (dist[u] != Integer.MAX_VALUE && dist[u] + w < dist[v]) return true;
            if (!directed && dist[v] != Integer.MAX_VALUE && dist[v] + w < dist[u]) return true;
        }
        return false;
    }
}
