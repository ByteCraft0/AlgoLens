#ifndef ALGOLENS_GRAPHS_H
#define ALGOLENS_GRAPHS_H

#include "common.h"
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef struct algolens_graph_edge {
    int u;
    int v;
    int weight;
} algolens_graph_edge_t;

typedef struct algolens_graph_result {
    int *values;
    size_t len;
    int flag;
    int count;
    int64_t total_weight;
    int *matrix;
    size_t matrix_dim;
} algolens_graph_result_t;

void algolens_graph_result_free(algolens_graph_result_t *res);

algolens_status_t algolens_graph_bfs(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out);
algolens_status_t algolens_graph_dfs(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out);
algolens_status_t algolens_connected_components(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_bipartite_graph_checking(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_undirected_cycle_detection(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_directed_cycle_detection(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_topological_sort_kahn(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_topological_sort_dfs(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_unweighted_shortest_path(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out);
algolens_status_t algolens_dijkstra(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out);
algolens_status_t algolens_bellman_ford(int n, const algolens_graph_edge_t *edges, size_t m, int directed, int source, algolens_graph_result_t *out);
algolens_status_t algolens_floyd_warshall(int n, const algolens_graph_edge_t *edges, size_t m, int directed, algolens_graph_result_t *out);
algolens_status_t algolens_dag_shortest_path(int n, const algolens_graph_edge_t *edges, size_t m, int source, algolens_graph_result_t *out);
algolens_status_t algolens_prim(int n, const algolens_graph_edge_t *edges, size_t m, int source, algolens_graph_result_t *out);
algolens_status_t algolens_kruskal(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_kosaraju(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_tarjan_scc(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_graph_bridges(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_articulation_points(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);
algolens_status_t algolens_disjoint_set_union(int n, const algolens_graph_edge_t *edges, size_t m, algolens_graph_result_t *out);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_GRAPHS_H */
