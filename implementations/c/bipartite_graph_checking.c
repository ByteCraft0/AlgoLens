#include <stdlib.h>

int is_bipartite_graph(int n, const int *u_edges, const int *v_edges, int m, int *out_colors) {
    if (n <= 0) return 1;
    int *color = out_colors ? out_colors : (int *)malloc((size_t)n * sizeof(int));
    int *queue = (int *)malloc((size_t)n * sizeof(int));
    if (!color || !queue) {
        if (!out_colors) free(color);
        free(queue);
        return 0;
    }
    for (int i = 0; i < n; ++i) color[i] = -1;

    int ok = 1;
    for (int start = 0; start < n && ok; ++start) {
        if (color[start] != -1) continue;
        color[start] = 0;
        int head = 0, tail = 0;
        queue[tail++] = start;
        while (head < tail && ok) {
            int u = queue[head++];
            for (int e = 0; e < m; ++e) {
                int v = -1;
                if (u_edges[e] == u) v = v_edges[e];
                else if (v_edges[e] == u) v = u_edges[e];
                if (v < 0 || v >= n) continue;
                if (color[v] == -1) {
                    color[v] = 1 - color[u];
                    queue[tail++] = v;
                } else if (color[v] == color[u]) {
                    ok = 0;
                    break;
                }
            }
        }
    }

    if (!out_colors) free(color);
    free(queue);
    return ok;
}
