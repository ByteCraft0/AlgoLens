#include <limits.h>
#include <stdlib.h>

int unweighted_shortest_path(int n, const int *u_edges, const int *v_edges, int m,
                             int directed, int source, int *out_dist) {
    if (n <= 0 || source < 0 || source >= n || !out_dist) return -1;
    int *queue = (int *)malloc((size_t)n * sizeof(int));
    if (!queue) return -1;
    for (int i = 0; i < n; ++i) out_dist[i] = INT_MAX;

    out_dist[source] = 0;
    int head = 0, tail = 0;
    queue[tail++] = source;
    while (head < tail) {
        int u = queue[head++];
        for (int e = 0; e < m; ++e) {
            int v = -1;
            if (u_edges[e] == u) v = v_edges[e];
            else if (!directed && v_edges[e] == u) v = u_edges[e];
            if (v >= 0 && v < n && out_dist[v] == INT_MAX) {
                out_dist[v] = out_dist[u] + 1;
                queue[tail++] = v;
            }
        }
    }
    free(queue);
    return 0;
}
