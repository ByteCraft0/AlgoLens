#include <stdlib.h>

static int topo_dfs_visit(int n, const int *u_edges, const int *v_edges, int m, int u,
                          int *state, int *post, int *idx) {
    state[u] = 1;
    for (int e = 0; e < m; ++e) {
        if (u_edges[e] != u) continue;
        int v = v_edges[e];
        if (v < 0 || v >= n) continue;
        if (state[v] == 1) return 1;
        if (state[v] == 0 && topo_dfs_visit(n, u_edges, v_edges, m, v, state, post, idx)) return 1;
    }
    state[u] = 2;
    post[(*idx)++] = u;
    return 0;
}

int topological_sort_dfs(int n, const int *u_edges, const int *v_edges, int m, int *out_order) {
    if (n <= 0 || !out_order) return 0;
    int *state = (int *)calloc((size_t)n, sizeof(int));
    int *post = (int *)malloc((size_t)n * sizeof(int));
    if (!state || !post) {
        free(state);
        free(post);
        return 0;
    }
    int idx = 0, cycle = 0;
    for (int i = 0; i < n; ++i) {
        if (state[i] == 0 && topo_dfs_visit(n, u_edges, v_edges, m, i, state, post, &idx)) {
            cycle = 1;
            break;
        }
    }
    if (!cycle && idx == n) {
        for (int i = 0; i < n; ++i) out_order[i] = post[n - 1 - i];
    }
    free(state);
    free(post);
    return (!cycle && idx == n) ? n : 0;
}
