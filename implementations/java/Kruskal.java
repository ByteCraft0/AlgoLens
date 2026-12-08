import java.util.*;

public class Kruskal {
    private static int find(int[] parent, int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    public static int mstWeight(int n, int[][] edges) {
        int[][] sorted = Arrays.copyOf(edges, edges.length);
        Arrays.sort(sorted, Comparator.comparingInt(a -> a[2]));
        int[] parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        int total = 0;
        for (int[] e : sorted) {
            int ru = find(parent, e[0]);
            int rv = find(parent, e[1]);
            if (ru != rv) {
                parent[rv] = ru;
                total += e[2];
            }
        }
        return total;
    }
}
