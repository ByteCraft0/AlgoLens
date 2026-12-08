#include <stdlib.h>

static void k_dfs1(int n, const int *u_edges, const int *v_edges, int m, int u,
                   int *vis, int *stack, int *top) {
    vis[u] = 1;
    for (int e = 0; e < m; ++e) {
        if (u_edges[e] == u && !vis[v_edges[e]]) {
            k_dfs1(n, u_edges, v_edges, m, v_edges[e], vis, stack, top);
        }
    }
    stack[(*top)++] = u;
}

static void k_dfs2(int n, const int *u_edges, const int *v_edges, int m, int u,
                   int *vis, int comp_id, int *out_comp) {
    vis[u] = 1;
    out_comp[u] = comp_id;
    for (int e = 0; e < m; ++e) {
        if (v_edges[e] == u && !vis[u_edges[e]]) {
            k_dfs2(n, u_edges, v_edges, m, u_edges[e], vis, comp_id, out_comp);
        }
    }
}

int kosaraju_scc(int n, const int *u_edges, const int *v_edges, int m, int *out_comp) {
    if (n <= 0 || !out_comp) return 0;
    int *vis = (int *)calloc((size_t)n, sizeof(int));
    int *stack = (int *)malloc((size_t)n * sizeof(int));
    if (!vis || !stack) {
        free(vis);
        free(stack);
        return 0;
    }
    int top = 0;
    for (int i = 0; i < n; ++i) {
        if (!vis[i]) k_dfs1(n, u_edges, v_edges, m, i, vis, stack, &top);
    }
    for (int i = 0; i < n; ++i) vis[i] = 0;
    int scc_count = 0;
    while (top > 0) {
        int u = stack[--top];
        if (!vis[u]) {
            k_dfs2(n, u_edges, v_edges, m, u, vis, scc_count, out_comp);
            scc_count++;
        }
    }
    free(vis);
    free(stack);
    return scc_count;
}
