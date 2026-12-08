#include <limits.h>
#include <stdlib.h>

int dag_shortest_path(int n, const int *u_edges, const int *v_edges, const int *weights, int m,
                      int source, int *out_dist) {
    if (n <= 0 || source < 0 || source >= n || !out_dist) return -1;
    int *indeg = (int *)calloc((size_t)n, sizeof(int));
    int *queue = (int *)malloc((size_t)n * sizeof(int));
    int *topo = (int *)malloc((size_t)n * sizeof(int));
    if (!indeg || !queue || !topo) {
        free(indeg);
        free(queue);
        free(topo);
        return -1;
    }
    for (int e = 0; e < m; ++e) indeg[v_edges[e]]++;
    int head = 0, tail = 0, count = 0;
    for (int i = 0; i < n; ++i) {
        if (indeg[i] == 0) queue[tail++] = i;
        out_dist[i] = INT_MAX;
    }
    while (head < tail) {
        int u = queue[head++];
        topo[count++] = u;
        for (int e = 0; e < m; ++e) {
            if (u_edges[e] == u && --indeg[v_edges[e]] == 0) {
                queue[tail++] = v_edges[e];
            }
        }
    }
    if (count != n) {
        free(indeg);
        free(queue);
        free(topo);
        return -1;
    }
    out_dist[source] = 0;
    for (int i = 0; i < n; ++i) {
        int u = topo[i];
        if (out_dist[u] == INT_MAX) continue;
        for (int e = 0; e < m; ++e) {
            if (u_edges[e] == u) {
                int v = v_edges[e];
                if (out_dist[u] + weights[e] < out_dist[v]) {
                    out_dist[v] = out_dist[u] + weights[e];
                }
            }
        }
    }
    free(indeg);
    free(queue);
    free(topo);
    return 0;
}
