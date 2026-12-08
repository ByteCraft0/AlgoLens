#include <stdlib.h>

/**
 * Breadth-First Search (BFS) on an adjacency-matrix or edge-list graph.
 * Writes traversal order into out_order and returns number of visited vertices.
 */
int graph_bfs(int n, const int *u_edges, const int *v_edges, int m, int directed, int source, int *out_order) {
    if (n <= 0 || source < 0 || source >= n || !out_order) return 0;
    int *visited = (int *)calloc((size_t)n, sizeof(int));
    int *queue = (int *)malloc((size_t)n * sizeof(int));
    if (!visited || !queue) {
        free(visited);
        free(queue);
        return 0;
    }

    int head = 0, tail = 0, count = 0;
    visited[source] = 1;
    queue[tail++] = source;

    while (head < tail) {
        int u = queue[head++];
        out_order[count++] = u;
        for (int v = 0; v < n; ++v) {
            if (visited[v]) continue;
            int has_edge = 0;
            for (int e = 0; e < m; ++e) {
                if ((u_edges[e] == u && v_edges[e] == v) ||
                    (!directed && u_edges[e] == v && v_edges[e] == u)) {
                    has_edge = 1;
                    break;
                }
            }
            if (has_edge) {
                visited[v] = 1;
                queue[tail++] = v;
            }
        }
    }

    free(visited);
    free(queue);
    return count;
}
