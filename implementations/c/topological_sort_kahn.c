#include <stdlib.h>

int topological_sort_kahn(int n, const int *u_edges, const int *v_edges, int m, int *out_order) {
    if (n <= 0 || !out_order) return 0;
    int *indeg = (int *)calloc((size_t)n, sizeof(int));
    int *queue = (int *)malloc((size_t)n * sizeof(int));
    if (!indeg || !queue) {
        free(indeg);
        free(queue);
        return 0;
    }
    for (int e = 0; e < m; ++e) {
        if (v_edges[e] >= 0 && v_edges[e] < n) indeg[v_edges[e]]++;
    }
    int head = 0, tail = 0, count = 0;
    for (int i = 0; i < n; ++i) {
        if (indeg[i] == 0) queue[tail++] = i;
    }
    while (head < tail) {
        int u = queue[head++];
        out_order[count++] = u;
        for (int e = 0; e < m; ++e) {
            if (u_edges[e] == u) {
                int v = v_edges[e];
                if (v >= 0 && v < n && --indeg[v] == 0) {
                    queue[tail++] = v;
                }
            }
        }
    }
    free(indeg);
    free(queue);
    return count == n ? count : 0;
}
