#include <limits.h>
#include <stdlib.h>

int dijkstra_shortest_path(int n, const int *u_edges, const int *v_edges, const int *weights, int m,
                           int directed, int source, int *out_dist) {
    if (n <= 0 || source < 0 || source >= n || !out_dist) return -1;
    for (int e = 0; e < m; ++e) {
        if (weights[e] < 0) return -1;
    }
    int *settled = (int *)calloc((size_t)n, sizeof(int));
    if (!settled) return -1;
    for (int i = 0; i < n; ++i) out_dist[i] = INT_MAX;
    out_dist[source] = 0;

    for (int iter = 0; iter < n; ++iter) {
        int u = -1;
        for (int i = 0; i < n; ++i) {
            if (!settled[i] && out_dist[i] != INT_MAX && (u == -1 || out_dist[i] < out_dist[u])) {
                u = i;
            }
        }
        if (u == -1) break;
        settled[u] = 1;
        for (int e = 0; e < m; ++e) {
            int v = -1;
            if (u_edges[e] == u) v = v_edges[e];
            else if (!directed && v_edges[e] == u) v = u_edges[e];
            if (v >= 0 && v < n && !settled[v] && out_dist[u] + weights[e] < out_dist[v]) {
                out_dist[v] = out_dist[u] + weights[e];
            }
        }
    }
    free(settled);
    return 0;
}
