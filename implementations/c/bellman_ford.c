#include <limits.h>

int bellman_ford(int n, const int *u_edges, const int *v_edges, const int *weights, int m,
                 int directed, int source, int *out_dist) {
    if (n <= 0 || source < 0 || source >= n || !out_dist) return -1;
    for (int i = 0; i < n; ++i) out_dist[i] = INT_MAX;
    out_dist[source] = 0;

    for (int pass = 0; pass < n - 1; ++pass) {
        int changed = 0;
        for (int e = 0; e < m; ++e) {
            int u = u_edges[e], v = v_edges[e], w = weights[e];
            if (out_dist[u] != INT_MAX && out_dist[u] + w < out_dist[v]) {
                out_dist[v] = out_dist[u] + w;
                changed = 1;
            }
            if (!directed && out_dist[v] != INT_MAX && out_dist[v] + w < out_dist[u]) {
                out_dist[u] = out_dist[v] + w;
                changed = 1;
            }
        }
        if (!changed) break;
    }

    for (int e = 0; e < m; ++e) {
        int u = u_edges[e], v = v_edges[e], w = weights[e];
        if (out_dist[u] != INT_MAX && out_dist[u] + w < out_dist[v]) return 1;
        if (!directed && out_dist[v] != INT_MAX && out_dist[v] + w < out_dist[u]) return 1;
    }
    return 0;
}
