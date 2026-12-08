#include <limits.h>
#include <stdlib.h>

int prim_mst(int n, const int *u_edges, const int *v_edges, const int *weights, int m,
             int source, int *out_edge_count) {
    if (n <= 0 || source < 0 || source >= n) return 0;
    int *in_mst = (int *)calloc((size_t)n, sizeof(int));
    if (!in_mst) return 0;
    in_mst[source] = 1;
    int total_weight = 0;
    int edges_added = 0;

    for (int iter = 0; iter < n - 1; ++iter) {
        int best_w = INT_MAX, best_v = -1;
        for (int e = 0; e < m; ++e) {
            int u = u_edges[e], v = v_edges[e], w = weights[e];
            if (in_mst[u] && !in_mst[v] && w < best_w) {
                best_w = w;
                best_v = v;
            } else if (in_mst[v] && !in_mst[u] && w < best_w) {
                best_w = w;
                best_v = u;
            }
        }
        if (best_v == -1) break;
        in_mst[best_v] = 1;
        total_weight += best_w;
        edges_added++;
    }
    if (out_edge_count) *out_edge_count = edges_added;
    free(in_mst);
    return total_weight;
}
