#include "algolens/graphs.h"
#include <limits.h>
#include <stdlib.h>
#include <string.h>

void algolens_graph_result_free(algolens_graph_result_t *res) {
    if (!res) return;
    free(res->values);
    free(res->matrix);
    res->values = NULL;
    res->matrix = NULL;
    res->len = 0;
    res->matrix_dim = 0;
}

static void init_result(algolens_graph_result_t *out) {
    memset(out, 0, sizeof(*out));
}

static int validate_graph_args(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!out || n <= 0) return 0;
    if (m > 0 && !edges) return 0;
    for (size_t i = 0; i < m; ++i) {
        if (edges[i].u < 0 || edges[i].u >= n || edges[i].v < 0 || edges[i].v >= n) return 0;
    }
    return 1;
}

algolens_status_t algolens_graph_bfs(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out) || source < 0 || source >= n) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *vis = (int *)calloc((size_t)n, sizeof(int));
    int *q = (int *)malloc((size_t)n * sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!vis || !q || !out->values) {
        free(vis); free(q); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    int head = 0, tail = 0;
    vis[source] = 1;
    q[tail++] = source;
    while (head < tail) {
        int u = q[head++];
        out->values[out->len++] = u;
        for (int v = 0; v < n; ++v) {
            if (vis[v]) continue;
            for (size_t e = 0; e < m; ++e) {
                if ((edges[e].u == u && edges[e].v == v) || (!directed && edges[e].u == v && edges[e].v == u)) {
                    vis[v] = 1;
                    q[tail++] = v;
                    break;
                }
            }
        }
    }
    out->count = (int)out->len;
    free(vis);
    free(q);
    return ALGOLENS_OK;
}

static void dfs_rec(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int u, int *vis, algolens_graph_result_t *out) {
    vis[u] = 1;
    out->values[out->len++] = u;
    for (int v = 0; v < n; ++v) {
        if (vis[v]) continue;
        for (size_t e = 0; e < m; ++e) {
            if ((edges[e].u == u && edges[e].v == v) || (!directed && edges[e].u == v && edges[e].v == u)) {
                dfs_rec(n, edges, m, directed, v, vis, out);
                break;
            }
        }
    }
}

algolens_status_t algolens_graph_dfs(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out) || source < 0 || source >= n) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *vis = (int *)calloc((size_t)n, sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!vis || !out->values) {
        free(vis); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    dfs_rec(n, edges, m, directed, source, vis, out);
    out->count = (int)out->len;
    free(vis);
    return ALGOLENS_OK;
}

static void cc_rec(int n, const algolens_graph_edge_t *edges, size_t m, int u, int cid, int *comp) {
    comp[u] = cid;
    for (size_t e = 0; e < m; ++e) {
        int v = -1;
        if (edges[e].u == u) v = edges[e].v;
        else if (edges[e].v == u) v = edges[e].u;
        if (v >= 0 && v < n && comp[v] == -1) cc_rec(n, edges, m, v, cid, comp);
    }
}

algolens_status_t algolens_connected_components(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!out->values) return ALGOLENS_ERR_ALLOC;
    out->len = (size_t)n;
    for (int i = 0; i < n; ++i) out->values[i] = -1;
    int count = 0;
    for (int i = 0; i < n; ++i) {
        if (out->values[i] == -1) cc_rec(n, edges, m, i, count++, out->values);
    }
    out->count = count;
    return ALGOLENS_OK;
}

algolens_status_t algolens_bipartite_graph_checking(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    out->values = (int *)malloc((size_t)n * sizeof(int));
    int *q = (int *)malloc((size_t)n * sizeof(int));
    if (!out->values || !q) {
        free(q); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    out->len = (size_t)n;
    for (int i = 0; i < n; ++i) out->values[i] = -1;
    int ok = 1;
    for (int s = 0; s < n && ok; ++s) {
        if (out->values[s] != -1) continue;
        out->values[s] = 0;
        int head = 0, tail = 0;
        q[tail++] = s;
        while (head < tail && ok) {
            int u = q[head++];
            for (size_t e = 0; e < m; ++e) {
                int v = -1;
                if (edges[e].u == u) v = edges[e].v;
                else if (edges[e].v == u) v = edges[e].u;
                if (v < 0) continue;
                if (out->values[v] == -1) {
                    out->values[v] = 1 - out->values[u];
                    q[tail++] = v;
                } else if (out->values[v] == out->values[u]) {
                    ok = 0;
                    break;
                }
            }
        }
    }
    out->flag = ok;
    free(q);
    return ALGOLENS_OK;
}

static int undir_cycle_dfs(int u, int parent, const algolens_graph_edge_t *edges, size_t m, int *vis) {
    vis[u] = 1;
    for (size_t e = 0; e < m; ++e) {
        int v = -1;
        if (edges[e].u == u) v = edges[e].v;
        else if (edges[e].v == u) v = edges[e].u;
        if (v < 0) continue;
        if (!vis[v]) {
            if (undir_cycle_dfs(v, u, edges, m, vis)) return 1;
        } else if (v != parent) {
            return 1;
        }
    }
    return 0;
}

algolens_status_t algolens_undirected_cycle_detection(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *vis = (int *)calloc((size_t)n, sizeof(int));
    if (!vis) return ALGOLENS_ERR_ALLOC;
    for (int i = 0; i < n; ++i) {
        if (!vis[i] && undir_cycle_dfs(i, -1, edges, m, vis)) {
            out->flag = 1;
            break;
        }
    }
    free(vis);
    return ALGOLENS_OK;
}

static int dir_cycle_dfs(int u, const algolens_graph_edge_t *edges, size_t m, int *st) {
    st[u] = 1;
    for (size_t e = 0; e < m; ++e) {
        if (edges[e].u != u) continue;
        int v = edges[e].v;
        if (st[v] == 1) return 1;
        if (st[v] == 0 && dir_cycle_dfs(v, edges, m, st)) return 1;
    }
    st[u] = 2;
    return 0;
}

algolens_status_t algolens_directed_cycle_detection(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *st = (int *)calloc((size_t)n, sizeof(int));
    if (!st) return ALGOLENS_ERR_ALLOC;
    for (int i = 0; i < n; ++i) {
        if (st[i] == 0 && dir_cycle_dfs(i, edges, m, st)) {
            out->flag = 1;
            break;
        }
    }
    free(st);
    return ALGOLENS_OK;
}

algolens_status_t algolens_topological_sort_kahn(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *indeg = (int *)calloc((size_t)n, sizeof(int));
    int *q = (int *)malloc((size_t)n * sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!indeg || !q || !out->values) {
        free(indeg); free(q); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    for (size_t e = 0; e < m; ++e) indeg[edges[e].v]++;
    int head = 0, tail = 0;
    for (int i = 0; i < n; ++i) if (indeg[i] == 0) q[tail++] = i;
    while (head < tail) {
        int u = q[head++];
        out->values[out->len++] = u;
        for (size_t e = 0; e < m; ++e) {
            if (edges[e].u == u && --indeg[edges[e].v] == 0) q[tail++] = edges[e].v;
        }
    }
    out->flag = ((int)out->len == n);
    out->count = (int)out->len;
    free(indeg);
    free(q);
    return ALGOLENS_OK;
}

static int topo_dfs_rec(int u, const algolens_graph_edge_t *edges, size_t m, int *st, int *post, int *idx) {
    st[u] = 1;
    for (size_t e = 0; e < m; ++e) {
        if (edges[e].u != u) continue;
        int v = edges[e].v;
        if (st[v] == 1) return 1;
        if (st[v] == 0 && topo_dfs_rec(v, edges, m, st, post, idx)) return 1;
    }
    st[u] = 2;
    post[(*idx)++] = u;
    return 0;
}

algolens_status_t algolens_topological_sort_dfs(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *st = (int *)calloc((size_t)n, sizeof(int));
    int *post = (int *)malloc((size_t)n * sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!st || !post || !out->values) {
        free(st); free(post); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    int idx = 0, cyc = 0;
    for (int i = 0; i < n; ++i) {
        if (st[i] == 0 && topo_dfs_rec(i, edges, m, st, post, &idx)) { cyc = 1; break; }
    }
    if (!cyc && idx == n) {
        out->flag = 1;
        out->len = (size_t)n;
        out->count = n;
        for (int i = 0; i < n; ++i) out->values[i] = post[n - 1 - i];
    }
    free(st);
    free(post);
    return ALGOLENS_OK;
}

algolens_status_t algolens_unweighted_shortest_path(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out) || source < 0 || source >= n) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *q = (int *)malloc((size_t)n * sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!q || !out->values) {
        free(q); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    out->len = (size_t)n;
    for (int i = 0; i < n; ++i) out->values[i] = INT_MAX;
    out->values[source] = 0;
    int head = 0, tail = 0;
    q[tail++] = source;
    while (head < tail) {
        int u = q[head++];
        for (size_t e = 0; e < m; ++e) {
            int v = -1;
            if (edges[e].u == u) v = edges[e].v;
            else if (!directed && edges[e].v == u) v = edges[e].u;
            if (v >= 0 && out->values[v] == INT_MAX) {
                out->values[v] = out->values[u] + 1;
                q[tail++] = v;
            }
        }
    }
    free(q);
    return ALGOLENS_OK;
}

algolens_status_t algolens_dijkstra(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out) || source < 0 || source >= n) return ALGOLENS_ERR_INVALID_ARG;
    for (size_t e = 0; e < m; ++e) if (edges[e].weight < 0) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *settled = (int *)calloc((size_t)n, sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!settled || !out->values) {
        free(settled); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    out->len = (size_t)n;
    for (int i = 0; i < n; ++i) out->values[i] = INT_MAX;
    out->values[source] = 0;
    for (int iter = 0; iter < n; ++iter) {
        int u = -1;
        for (int i = 0; i < n; ++i) {
            if (!settled[i] && out->values[i] != INT_MAX && (u == -1 || out->values[i] < out->values[u])) u = i;
        }
        if (u == -1) break;
        settled[u] = 1;
        for (size_t e = 0; e < m; ++e) {
            int v = -1;
            if (edges[e].u == u) v = edges[e].v;
            else if (!directed && edges[e].v == u) v = edges[e].u;
            if (v >= 0 && !settled[v] && out->values[u] + edges[e].weight < out->values[v]) {
                out->values[v] = out->values[u] + edges[e].weight;
            }
        }
    }
    free(settled);
    return ALGOLENS_OK;
}

algolens_status_t algolens_bellman_ford(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out) || source < 0 || source >= n) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!out->values) return ALGOLENS_ERR_ALLOC;
    out->len = (size_t)n;
    for (int i = 0; i < n; ++i) out->values[i] = INT_MAX;
    out->values[source] = 0;
    for (int pass = 0; pass < n - 1; ++pass) {
        int changed = 0;
        for (size_t e = 0; e < m; ++e) {
            int u = edges[e].u, v = edges[e].v, w = edges[e].weight;
            if (out->values[u] != INT_MAX && out->values[u] + w < out->values[v]) {
                out->values[v] = out->values[u] + w;
                changed = 1;
            }
            if (!directed && out->values[v] != INT_MAX && out->values[v] + w < out->values[u]) {
                out->values[u] = out->values[v] + w;
                changed = 1;
            }
        }
        if (!changed) break;
    }
    for (size_t e = 0; e < m; ++e) {
        int u = edges[e].u, v = edges[e].v, w = edges[e].weight;
        if ((out->values[u] != INT_MAX && out->values[u] + w < out->values[v]) ||
            (!directed && out->values[v] != INT_MAX && out->values[v] + w < out->values[u])) {
            out->flag = 1;
            break;
        }
    }
    return ALGOLENS_OK;
}

algolens_status_t algolens_floyd_warshall(int n, const algolens_graph_edge_t *edges, size_t m, int directed, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    out->matrix = (int *)malloc((size_t)n * (size_t)n * sizeof(int));
    if (!out->matrix) return ALGOLENS_ERR_ALLOC;
    out->matrix_dim = (size_t)n;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) out->matrix[i * n + j] = (i == j) ? 0 : INT_MAX;
    }
    for (size_t e = 0; e < m; ++e) {
        int u = edges[e].u, v = edges[e].v, w = edges[e].weight;
        if (w < out->matrix[u * n + v]) out->matrix[u * n + v] = w;
        if (!directed && w < out->matrix[v * n + u]) out->matrix[v * n + u] = w;
    }
    for (int k = 0; k < n; ++k) {
        for (int i = 0; i < n; ++i) {
            int dik = out->matrix[i * n + k];
            if (dik == INT_MAX) continue;
            for (int j = 0; j < n; ++j) {
                int dkj = out->matrix[k * n + j];
                if (dkj != INT_MAX && dik + dkj < out->matrix[i * n + j]) out->matrix[i * n + j] = dik + dkj;
            }
        }
    }
    for (int i = 0; i < n; ++i) if (out->matrix[i * n + i] < 0) out->flag = 1;
    return ALGOLENS_OK;
}

algolens_status_t algolens_dag_shortest_path(int n, const algolens_graph_edge_t *edges, size_t m, int source, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out) || source < 0 || source >= n) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    algolens_graph_result_t topo;
    algolens_status_t st = algolens_topological_sort_kahn(n, edges, m, &topo);
    if (st != ALGOLENS_OK) return st;
    if (!topo.flag) {
        algolens_graph_result_free(&topo);
        out->flag = 0;
        return ALGOLENS_OK;
    }
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!out->values) {
        algolens_graph_result_free(&topo);
        return ALGOLENS_ERR_ALLOC;
    }
    out->len = (size_t)n;
    out->flag = 1;
    for (int i = 0; i < n; ++i) out->values[i] = INT_MAX;
    out->values[source] = 0;
    for (size_t i = 0; i < topo.len; ++i) {
        int u = topo.values[i];
        if (out->values[u] == INT_MAX) continue;
        for (size_t e = 0; e < m; ++e) {
            if (edges[e].u == u && out->values[u] + edges[e].weight < out->values[edges[e].v]) {
                out->values[edges[e].v] = out->values[u] + edges[e].weight;
            }
        }
    }
    algolens_graph_result_free(&topo);
    return ALGOLENS_OK;
}

algolens_status_t algolens_prim(int n, const algolens_graph_edge_t *edges, size_t m, int source, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out) || source < 0 || source >= n) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *in_mst = (int *)calloc((size_t)n, sizeof(int));
    if (!in_mst) return ALGOLENS_ERR_ALLOC;
    in_mst[source] = 1;
    for (int iter = 0; iter < n - 1; ++iter) {
        int best_w = INT_MAX, best_v = -1;
        for (size_t e = 0; e < m; ++e) {
            int u = edges[e].u, v = edges[e].v, w = edges[e].weight;
            if (in_mst[u] && !in_mst[v] && w < best_w) { best_w = w; best_v = v; }
            else if (in_mst[v] && !in_mst[u] && w < best_w) { best_w = w; best_v = u; }
        }
        if (best_v == -1) break;
        in_mst[best_v] = 1;
        out->total_weight += best_w;
        out->count++;
    }
    out->flag = (out->count == n - 1);
    free(in_mst);
    return ALGOLENS_OK;
}

static int cmp_graph_edge(const void *a, const void *b) {
    const algolens_graph_edge_t *ea = (const algolens_graph_edge_t *)a;
    const algolens_graph_edge_t *eb = (const algolens_graph_edge_t *)b;
    return (ea->weight > eb->weight) - (ea->weight < eb->weight);
}

static int dsu_find_c(int *parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

algolens_status_t algolens_kruskal(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    algolens_graph_edge_t *sorted = m > 0 ? (algolens_graph_edge_t *)malloc(m * sizeof(algolens_graph_edge_t)) : NULL;
    int *parent = (int *)malloc((size_t)n * sizeof(int));
    if ((m > 0 && !sorted) || !parent) {
        free(sorted); free(parent);
        return ALGOLENS_ERR_ALLOC;
    }
    if (m > 0) {
        memcpy(sorted, edges, m * sizeof(algolens_graph_edge_t));
        qsort(sorted, m, sizeof(algolens_graph_edge_t), cmp_graph_edge);
    }
    for (int i = 0; i < n; ++i) parent[i] = i;
    for (size_t i = 0; i < m; ++i) {
        int ru = dsu_find_c(parent, sorted[i].u);
        int rv = dsu_find_c(parent, sorted[i].v);
        if (ru != rv) {
            parent[rv] = ru;
            out->total_weight += sorted[i].weight;
            out->count++;
        }
    }
    out->flag = (out->count == n - 1);
    free(sorted);
    free(parent);
    return ALGOLENS_OK;
}

static void k_dfs1_c(int u, const algolens_graph_edge_t *edges, size_t m, int *vis, int *st, int *top) {
    vis[u] = 1;
    for (size_t e = 0; e < m; ++e) if (edges[e].u == u && !vis[edges[e].v]) k_dfs1_c(edges[e].v, edges, m, vis, st, top);
    st[(*top)++] = u;
}

static void k_dfs2_c(int u, const algolens_graph_edge_t *edges, size_t m, int *vis, int cid, int *comp) {
    vis[u] = 1;
    comp[u] = cid;
    for (size_t e = 0; e < m; ++e) if (edges[e].v == u && !vis[edges[e].u]) k_dfs2_c(edges[e].u, edges, m, vis, cid, comp);
}

algolens_status_t algolens_kosaraju(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *vis = (int *)calloc((size_t)n, sizeof(int));
    int *st = (int *)malloc((size_t)n * sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!vis || !st || !out->values) {
        free(vis); free(st); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    out->len = (size_t)n;
    int top = 0;
    for (int i = 0; i < n; ++i) if (!vis[i]) k_dfs1_c(i, edges, m, vis, st, &top);
    memset(vis, 0, (size_t)n * sizeof(int));
    while (top > 0) {
        int u = st[--top];
        if (!vis[u]) k_dfs2_c(u, edges, m, vis, out->count++, out->values);
    }
    free(vis);
    free(st);
    return ALGOLENS_OK;
}

typedef struct {
    int timer, top, scc_count;
    int *disc, *low, *on_stack, *stack, *comp;
} c_tarjan_t;

static void tarjan_rec_c(int u, const algolens_graph_edge_t *edges, size_t m, c_tarjan_t *st) {
    st->disc[u] = st->low[u] = ++st->timer;
    st->stack[st->top++] = u;
    st->on_stack[u] = 1;
    for (size_t e = 0; e < m; ++e) {
        if (edges[e].u != u) continue;
        int v = edges[e].v;
        if (!st->disc[v]) {
            tarjan_rec_c(v, edges, m, st);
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

algolens_status_t algolens_tarjan_scc(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    c_tarjan_t st;
    st.timer = st.top = st.scc_count = 0;
    st.disc = (int *)calloc((size_t)n, sizeof(int));
    st.low = (int *)calloc((size_t)n, sizeof(int));
    st.on_stack = (int *)calloc((size_t)n, sizeof(int));
    st.stack = (int *)malloc((size_t)n * sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!st.disc || !st.low || !st.on_stack || !st.stack || !out->values) {
        free(st.disc); free(st.low); free(st.on_stack); free(st.stack); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    st.comp = out->values;
    out->len = (size_t)n;
    for (int i = 0; i < n; ++i) if (!st.disc[i]) tarjan_rec_c(i, edges, m, &st);
    out->count = st.scc_count;
    free(st.disc); free(st.low); free(st.on_stack); free(st.stack);
    return ALGOLENS_OK;
}

static void bridge_rec_c(int u, int parent, const algolens_graph_edge_t *edges, size_t m, int *timer, int *disc, int *low, int *count) {
    disc[u] = low[u] = ++(*timer);
    for (size_t e = 0; e < m; ++e) {
        int v = -1;
        if (edges[e].u == u) v = edges[e].v;
        else if (edges[e].v == u) v = edges[e].u;
        if (v < 0 || v == parent) continue;
        if (!disc[v]) {
            bridge_rec_c(v, u, edges, m, timer, disc, low, count);
            if (low[v] < low[u]) low[u] = low[v];
            if (low[v] > disc[u]) (*count)++;
        } else if (disc[v] < low[u]) {
            low[u] = disc[v];
        }
    }
}

algolens_status_t algolens_graph_bridges(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *disc = (int *)calloc((size_t)n, sizeof(int));
    int *low = (int *)calloc((size_t)n, sizeof(int));
    if (!disc || !low) {
        free(disc); free(low);
        return ALGOLENS_ERR_ALLOC;
    }
    int timer = 0;
    for (int i = 0; i < n; ++i) if (!disc[i]) bridge_rec_c(i, -1, edges, m, &timer, disc, low, &out->count);
    free(disc);
    free(low);
    return ALGOLENS_OK;
}

static void ap_rec_c(int u, int parent, const algolens_graph_edge_t *edges, size_t m, int *timer, int *disc, int *low, int *is_ap) {
    disc[u] = low[u] = ++(*timer);
    int children = 0;
    for (size_t e = 0; e < m; ++e) {
        int v = -1;
        if (edges[e].u == u) v = edges[e].v;
        else if (edges[e].v == u) v = edges[e].u;
        if (v < 0 || v == parent) continue;
        if (!disc[v]) {
            children++;
            ap_rec_c(v, u, edges, m, timer, disc, low, is_ap);
            if (low[v] < low[u]) low[u] = low[v];
            if ((parent == -1 && children > 1) || (parent != -1 && low[v] >= disc[u])) is_ap[u] = 1;
        } else if (disc[v] < low[u]) {
            low[u] = disc[v];
        }
    }
}

algolens_status_t algolens_articulation_points(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *disc = (int *)calloc((size_t)n, sizeof(int));
    int *low = (int *)calloc((size_t)n, sizeof(int));
    out->values = (int *)calloc((size_t)n, sizeof(int));
    if (!disc || !low || !out->values) {
        free(disc); free(low); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    out->len = (size_t)n;
    int timer = 0;
    for (int i = 0; i < n; ++i) if (!disc[i]) ap_rec_c(i, -1, edges, m, &timer, disc, low, out->values);
    for (int i = 0; i < n; ++i) if (out->values[i]) out->count++;
    free(disc);
    free(low);
    return ALGOLENS_OK;
}

algolens_status_t algolens_disjoint_set_union(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out) {
    if (!validate_graph_args(n, edges, m, out)) return ALGOLENS_ERR_INVALID_ARG;
    init_result(out);
    int *rank = (int *)calloc((size_t)n, sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!rank || !out->values) {
        free(rank); algolens_graph_result_free(out);
        return ALGOLENS_ERR_ALLOC;
    }
    out->len = (size_t)n;
    out->count = n;
    for (int i = 0; i < n; ++i) out->values[i] = i;
    for (size_t e = 0; e < m; ++e) {
        int ru = dsu_find_c(out->values, edges[e].u);
        int rv = dsu_find_c(out->values, edges[e].v);
        if (ru != rv) {
            if (rank[ru] < rank[rv]) out->values[ru] = rv;
            else if (rank[ru] > rank[rv]) out->values[rv] = ru;
            else { out->values[rv] = ru; rank[ru]++; }
            out->count--;
        }
    }
    for (int i = 0; i < n; ++i) out->values[i] = dsu_find_c(out->values, i);
    free(rank);
    return ALGOLENS_OK;
}
