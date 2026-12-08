#include <stdlib.h>

static int undir_dfs(int n, const int *u_edges, const int *v_edges, int m, int u, int parent, int *visited) {
    visited[u] = 1;
    for (int e = 0; e < m; ++e) {
        int v = -1;
        if (u_edges[e] == u) v = v_edges[e];
        else if (v_edges[e] == u) v = u_edges[e];
        if (v < 0 || v >= n) continue;
        if (!visited[v]) {
            if (undir_dfs(n, u_edges, v_edges, m, v, u, visited)) return 1;
        } else if (v != parent) {
            return 1;
        }
    }
    return 0;
}

int has_undirected_cycle(int n, const int *u_edges, const int *v_edges, int m) {
    if (n <= 0 || m <= 0) return 0;
    int *visited = (int *)calloc((size_t)n, sizeof(int));
    if (!visited) return 0;
    int has_cycle = 0;
    for (int i = 0; i < n; ++i) {
        if (!visited[i] && undir_dfs(n, u_edges, v_edges, m, i, -1, visited)) {
            has_cycle = 1;
            break;
        }
    }
    free(visited);
    return has_cycle;
}
