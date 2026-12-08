#include <stdlib.h>

static void dfs_visit(int n, const int *u_edges, const int *v_edges, int m, int directed,
                      int u, int *visited, int *out_order, int *count) {
    visited[u] = 1;
    out_order[(*count)++] = u;
    for (int v = 0; v < n; ++v) {
        if (visited[v]) continue;
        int has_edge = 0;
        for (int e = 0; e < m; ++e) {
            if ((u_edges[e] == u && v_edges[e] == v) ||
                (!directed && u_edges[e] == v && v_edges[e] == u)) {
                has_edge = 1;
                break;
            }
        }
        if (has_edge) {
            dfs_visit(n, u_edges, v_edges, m, directed, v, visited, out_order, count);
        }
    }
}

int graph_dfs(int n, const int *u_edges, const int *v_edges, int m, int directed, int source, int *out_order) {
    if (n <= 0 || source < 0 || source >= n || !out_order) return 0;
    int *visited = (int *)calloc((size_t)n, sizeof(int));
    if (!visited) return 0;
    int count = 0;
    dfs_visit(n, u_edges, v_edges, m, directed, source, visited, out_order, &count);
    free(visited);
    return count;
}
