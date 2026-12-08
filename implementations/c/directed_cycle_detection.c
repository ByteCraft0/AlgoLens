#include <stdlib.h>

static int dir_dfs(int n, const int *u_edges, const int *v_edges, int m, int u, int *state) {
    state[u] = 1;
    for (int e = 0; e < m; ++e) {
        if (u_edges[e] != u) continue;
        int v = v_edges[e];
        if (v < 0 || v >= n) continue;
        if (state[v] == 1) return 1;
        if (state[v] == 0 && dir_dfs(n, u_edges, v_edges, m, v, state)) return 1;
    }
    state[u] = 2;
    return 0;
}

int has_directed_cycle(int n, const int *u_edges, const int *v_edges, int m) {
    if (n <= 0 || m <= 0) return 0;
    int *state = (int *)calloc((size_t)n, sizeof(int));
    if (!state) return 0;
    int has_cycle = 0;
    for (int i = 0; i < n; ++i) {
        if (state[i] == 0 && dir_dfs(n, u_edges, v_edges, m, i, state)) {
            has_cycle = 1;
            break;
        }
    }
    free(state);
    return has_cycle;
}
