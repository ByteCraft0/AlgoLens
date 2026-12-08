#include <stdlib.h>

typedef struct {
    int timer;
    int *disc;
    int *low;
    int *is_ap;
} ApState;

static void ap_dfs(int u, int parent, const int *u_edges, const int *v_edges, int m, ApState *st) {
    st->disc[u] = st->low[u] = ++st->timer;
    int children = 0;
    for (int e = 0; e < m; ++e) {
        int v = -1;
        if (u_edges[e] == u) v = v_edges[e];
        else if (v_edges[e] == u) v = u_edges[e];
        if (v < 0 || v == parent) continue;
        if (!st->disc[v]) {
            children++;
            ap_dfs(v, u, u_edges, v_edges, m, st);
            if (st->low[v] < st->low[u]) st->low[u] = st->low[v];
            if ((parent == -1 && children > 1) || (parent != -1 && st->low[v] >= st->disc[u])) {
                st->is_ap[u] = 1;
            }
        } else if (st->disc[v] < st->low[u]) {
            st->low[u] = st->disc[v];
        }
    }
}

int find_articulation_points(int n, const int *u_edges, const int *v_edges, int m, int *out_is_ap) {
    if (n <= 0 || !out_is_ap) return 0;
    ApState st;
    st.timer = 0;
    st.disc = (int *)calloc((size_t)n, sizeof(int));
    st.low = (int *)calloc((size_t)n, sizeof(int));
    st.is_ap = out_is_ap;
    for (int i = 0; i < n; ++i) out_is_ap[i] = 0;
    if (!st.disc || !st.low) {
        free(st.disc); free(st.low);
        return 0;
    }
    for (int i = 0; i < n; ++i) {
        if (!st.disc[i]) ap_dfs(i, -1, u_edges, v_edges, m, &st);
    }
    int count = 0;
    for (int i = 0; i < n; ++i) if (out_is_ap[i]) count++;
    free(st.disc);
    free(st.low);
    return count;
}
