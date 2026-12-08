#include <stdlib.h>

typedef struct {
    int timer;
    int top;
    int scc_count;
    int *disc;
    int *low;
    int *on_stack;
    int *stack;
    int *comp;
} TarjanState;

static void tarjan_dfs(int u, const int *u_edges, const int *v_edges, int m, TarjanState *st) {
    st->disc[u] = st->low[u] = ++st->timer;
    st->stack[st->top++] = u;
    st->on_stack[u] = 1;
    for (int e = 0; e < m; ++e) {
        if (u_edges[e] != u) continue;
        int v = v_edges[e];
        if (!st->disc[v]) {
            tarjan_dfs(v, u_edges, v_edges, m, st);
            if (st->low[v] < st->low[u]) st->low[u] = st->low[v];
        } else if (st->on_stack[v] && st->disc[v] < st->low[u]) {
            st->low[u] = st->disc[v];
        }
    }
    if (st->low[u] == st->disc[u]) {
        while (st->top > 0) {
            int w = st->stack[--st->top];
            st->on_stack[w] = 0;
            st->comp[w] = st->scc_count;
            if (w == u) break;
        }
        st->scc_count++;
    }
}

int tarjan_scc(int n, const int *u_edges, const int *v_edges, int m, int *out_comp) {
    if (n <= 0 || !out_comp) return 0;
    TarjanState st;
    st.timer = 0;
    st.top = 0;
    st.scc_count = 0;
    st.disc = (int *)calloc((size_t)n, sizeof(int));
    st.low = (int *)calloc((size_t)n, sizeof(int));
    st.on_stack = (int *)calloc((size_t)n, sizeof(int));
    st.stack = (int *)malloc((size_t)n * sizeof(int));
    st.comp = out_comp;
    if (!st.disc || !st.low || !st.on_stack || !st.stack) {
        free(st.disc); free(st.low); free(st.on_stack); free(st.stack);
        return 0;
    }
    for (int i = 0; i < n; ++i) {
        if (!st.disc[i]) tarjan_dfs(i, u_edges, v_edges, m, &st);
    }
    free(st.disc); free(st.low); free(st.on_stack); free(st.stack);
    return st.scc_count;
}
