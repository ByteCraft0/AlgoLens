#include <stdlib.h>

typedef struct {
    int u;
    int v;
    int w;
} KruskalEdge;

static int cmp_kruskal_edge(const void *a, const void *b) {
    const KruskalEdge *ea = (const KruskalEdge *)a;
    const KruskalEdge *eb = (const KruskalEdge *)b;
    return (ea->w > eb->w) - (ea->w < eb->w);
}

static int kruskal_find(int *parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int kruskal_mst(int n, const int *u_edges, const int *v_edges, const int *weights, int m, int *out_edge_count) {
    if (n <= 0 || m <= 0) {
        if (out_edge_count) *out_edge_count = 0;
        return 0;
    }
    KruskalEdge *edges = (KruskalEdge *)malloc((size_t)m * sizeof(KruskalEdge));
    int *parent = (int *)malloc((size_t)n * sizeof(int));
    if (!edges || !parent) {
        free(edges);
        free(parent);
        return 0;
    }
    for (int i = 0; i < m; ++i) {
        edges[i].u = u_edges[i];
        edges[i].v = v_edges[i];
        edges[i].w = weights[i];
    }
    for (int i = 0; i < n; ++i) parent[i] = i;
    qsort(edges, (size_t)m, sizeof(KruskalEdge), cmp_kruskal_edge);

    int total_weight = 0, added = 0;
    for (int i = 0; i < m; ++i) {
        int ru = kruskal_find(parent, edges[i].u);
        int rv = kruskal_find(parent, edges[i].v);
        if (ru != rv) {
            parent[rv] = ru;
            total_weight += edges[i].w;
            added++;
        }
    }
    if (out_edge_count) *out_edge_count = added;
    free(edges);
    free(parent);
    return total_weight;
}
