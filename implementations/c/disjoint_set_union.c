#include <stdlib.h>

static int dsu_find_root(int *parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int dsu_process_unions(int n, const int *u_edges, const int *v_edges, int m, int *out_parent) {
    if (n <= 0 || !out_parent) return 0;
    int *rank = (int *)calloc((size_t)n, sizeof(int));
    if (!rank) return 0;
    for (int i = 0; i < n; ++i) out_parent[i] = i;
    int components = n;

    for (int e = 0; e < m; ++e) {
        int ru = dsu_find_root(out_parent, u_edges[e]);
        int rv = dsu_find_root(out_parent, v_edges[e]);
        if (ru != rv) {
            if (rank[ru] < rank[rv]) out_parent[ru] = rv;
            else if (rank[ru] > rank[rv]) out_parent[rv] = ru;
            else {
                out_parent[rv] = ru;
                rank[ru]++;
            }
            components--;
        }
    }
    for (int i = 0; i < n; ++i) out_parent[i] = dsu_find_root(out_parent, i);
    free(rank);
    return components;
}
