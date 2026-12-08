#ifndef ALGOLENS_CPP_GRAPHS_HPP
#define ALGOLENS_CPP_GRAPHS_HPP

#include <cstdint>
#include <vector>

namespace algolens {
namespace graphs {

enum class GraphOpKind {
    INIT_GRAPH = 1,
    ADD_VERTEX = 2,
    ADD_EDGE = 3,
    RELAX_EDGE = 4,
    UNION_SET = 5,
    FIND_SET = 6
};

struct GraphEdge {
    int u = 0;
    int v = 0;
    int weight = 1;
};

struct GraphResult {
    std::vector<int> values;
    bool flag = false;
    int count = 0;
    std::int64_t total_weight = 0;
    std::vector<std::vector<int>> matrix;
};

GraphResult graph_bfs(int n, const std::vector<GraphEdge>& edges, bool directed, int source);
GraphResult graph_dfs(int n, const std::vector<GraphEdge>& edges, bool directed, int source);
GraphResult connected_components(int n, const std::vector<GraphEdge>& edges);
GraphResult bipartite_graph_checking(int n, const std::vector<GraphEdge>& edges);
GraphResult undirected_cycle_detection(int n, const std::vector<GraphEdge>& edges);
GraphResult directed_cycle_detection(int n, const std::vector<GraphEdge>& edges);
GraphResult topological_sort_kahn(int n, const std::vector<GraphEdge>& edges);
GraphResult topological_sort_dfs(int n, const std::vector<GraphEdge>& edges);
GraphResult unweighted_shortest_path(int n, const std::vector<GraphEdge>& edges, bool directed, int source);
GraphResult dijkstra(int n, const std::vector<GraphEdge>& edges, bool directed, int source);
GraphResult bellman_ford(int n, const std::vector<GraphEdge>& edges, bool directed, int source);
GraphResult floyd_warshall(int n, const std::vector<GraphEdge>& edges, bool directed);
GraphResult dag_shortest_path(int n, const std::vector<GraphEdge>& edges, int source);
GraphResult prim(int n, const std::vector<GraphEdge>& edges, int source);
GraphResult kruskal(int n, const std::vector<GraphEdge>& edges);
GraphResult kosaraju(int n, const std::vector<GraphEdge>& edges);
GraphResult tarjan_scc(int n, const std::vector<GraphEdge>& edges);
GraphResult graph_bridges(int n, const std::vector<GraphEdge>& edges);
GraphResult articulation_points(int n, const std::vector<GraphEdge>& edges);
GraphResult disjoint_set_union(int n, const std::vector<GraphEdge>& edges);

} // namespace graphs
} // namespace algolens

#endif // ALGOLENS_CPP_GRAPHS_HPP
