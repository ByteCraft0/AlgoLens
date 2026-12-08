#include <limits.h>

int floyd_warshall(int n, const int *u_edges, const int *v_edges, const int *weights, int m,
                   int directed, int *out_matrix) {
    if (n <= 0 || !out_matrix) return -1;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            out_matrix[i * n + j] = (i == j) ? 0 : INT_MAX;
        }
    }
    for (int e = 0; e < m; ++e) {
        int u = u_edges[e], v = v_edges[e], w = weights[e];
        if (u >= 0 && u < n && v >= 0 && v < n) {
            if (w < out_matrix[u * n + v]) out_matrix[u * n + v] = w;
            if (!directed && w < out_matrix[v * n + u]) out_matrix[v * n + u] = w;
        }
    }
    for (int k = 0; k < n; ++k) {
        for (int i = 0; i < n; ++i) {
            int dik = out_matrix[i * n + k];
            if (dik == INT_MAX) continue;
            for (int j = 0; j < n; ++j) {
                int dkj = out_matrix[k * n + j];
                if (dkj != INT_MAX && dik + dkj < out_matrix[i * n + j]) {
                    out_matrix[i * n + j] = dik + dkj;
                }
            }
        }
    }
    for (int i = 0; i < n; ++i) {
        if (out_matrix[i * n + i] < 0) return 1;
    }
    return 0;
}
