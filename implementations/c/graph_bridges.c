#include <stdlib.h>

typedef struct {
    int timer;
    int bridge_count;
    int *disc;
    int *low;
    int *out_u;
    int *out_v;
} BridgeState;

static void bridge_dfs(int u, int parent, const int *u_edges, const int *v_edges, int m, BridgeState *st) {
    st->disc[u] = st->low[u] = ++st->timer;
    for (int e = 0; e < m; ++e) {
        int v = -1;
        if (u_edges[e] == u) v = v_edges[e];
        else if (v_edges[e] == u) v = u_edges[e];
        if (v < 0 || v == parent) continue;
        if (!st->disc[v]) {
            bridge_dfs(v, u, u_edges, v_edges, m, st);
            if (st->low[v] < st->low[u]) st->low[u] = st->low[v];
            if (st->low[v] > st->disc[u]) {
                if (st->out_u && st->out_v) {
                    st->out_u[st->bridge_count] = u;
                    st->out_v[st->bridge_count] = v;
                }
                st->bridge_count++;
            }
        } else if (st->disc[v] < st->low[u]) {
            st->low[u] = st->disc[v];
        }
    }
}

int find_graph_bridges(int n, const int *u_edges, const int *v_edges, int m, int *out_u, int *out_v) {
    if (n <= 0) return 0;
    BridgeState st;
    st.timer = 0;
    st.bridge_count = 0;
    st.disc = (int *)calloc((size_t)n, sizeof(int));
    st.low = (int *)calloc((size_t)n, sizeof(int));
    st.out_u = out_u;
    st.out_v = out_v;
    if (!st.disc || !st.low) {
        free(st.disc); free(st.low);
        return 0;
    }
    for (int i = 0; i < n; ++i) {
        if (!st.disc[i]) bridge_dfs(i, -1, u_edges, v_edges, m, &st);
    }
    free(st.disc);
    free(st.low);
    return st.bridge_count;
}
