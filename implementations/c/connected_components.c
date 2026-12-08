#include <stdlib.h>

static void cc_dfs(int n, const int *u_edges, const int *v_edges, int m, int u, int comp_id, int *comp) {
    comp[u] = comp_id;
    for (int e = 0; e < m; ++e) {
        int nxt = -1;
        if (u_edges[e] == u) nxt = v_edges[e];
        else if (v_edges[e] == u) nxt = u_edges[e];
        if (nxt >= 0 && nxt < n && comp[nxt] == -1) {
            cc_dfs(n, u_edges, v_edges, m, nxt, comp_id, comp);
        }
    }
}

int connected_components(int n, const int *u_edges, const int *v_edges, int m, int *out_comp) {
    if (n <= 0 || !out_comp) return 0;
    for (int i = 0; i < n; ++i) out_comp[i] = -1;
    int count = 0;
    for (int i = 0; i < n; ++i) {
        if (out_comp[i] == -1) {
            cc_dfs(n, u_edges, v_edges, m, i, count, out_comp);
            count++;
        }
    }
    return count;
}
