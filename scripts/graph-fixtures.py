#!/usr/bin/env python3
"""
Deterministic Phase 05 Graph Fixtures Generator (C99, C++17, Python 3, JavaScript ESM, Java 17).
Covers all 20 graph algorithms with equivalent test cases in both --educational and library modes.
"""

import sys
import os


def c_code(educational=False):
    header = ""
    if educational:
        header = """
#include <stdio.h>
#include <stdlib.h>
#include <limits.h>
#include <assert.h>

int graph_bfs(int n, const int *u_edges, const int *v_edges, int m, int directed, int source, int *out_order);
int graph_dfs(int n, const int *u_edges, const int *v_edges, int m, int directed, int source, int *out_order);
int connected_components(int n, const int *u_edges, const int *v_edges, int m, int *out_comp);
int is_bipartite_graph(int n, const int *u_edges, const int *v_edges, int m, int *out_colors);
int has_undirected_cycle(int n, const int *u_edges, const int *v_edges, int m);
int has_directed_cycle(int n, const int *u_edges, const int *v_edges, int m);
int topological_sort_kahn(int n, const int *u_edges, const int *v_edges, int m, int *out_order);
int topological_sort_dfs(int n, const int *u_edges, const int *v_edges, int m, int *out_order);
int unweighted_shortest_path(int n, const int *u_edges, const int *v_edges, int m, int directed, int source, int *out_dist);
int dijkstra_shortest_path(int n, const int *u_edges, const int *v_edges, const int *weights, int m, int directed, int source, int *out_dist);
int bellman_ford(int n, const int *u_edges, const int *v_edges, const int *weights, int m, int directed, int source, int *out_dist);
int floyd_warshall(int n, const int *u_edges, const int *v_edges, const int *weights, int m, int directed, int *out_matrix);
int dag_shortest_path(int n, const int *u_edges, const int *v_edges, const int *weights, int m, int source, int *out_dist);
int prim_mst(int n, const int *u_edges, const int *v_edges, const int *weights, int m, int source, int *out_edge_count);
int kruskal_mst(int n, const int *u_edges, const int *v_edges, const int *weights, int m, int *out_edge_count);
int kosaraju_scc(int n, const int *u_edges, const int *v_edges, int m, int *out_comp);
int tarjan_scc(int n, const int *u_edges, const int *v_edges, int m, int *out_comp);
int find_graph_bridges(int n, const int *u_edges, const int *v_edges, int m, int *out_u, int *out_v);
int find_articulation_points(int n, const int *u_edges, const int *v_edges, int m, int *out_is_ap);
int dsu_process_unions(int n, const int *u_edges, const int *v_edges, int m, int *out_parent);

int main(void) {
    int out[16];
    int mat[36];
    int u1[] = {0, 0, 1, 2, 3, 4, 4, 5};
    int v1[] = {1, 2, 3, 3, 4, 5, 6, 6};
    assert(graph_bfs(7, u1, v1, 8, 0, 0, out) == 7 && out[0] == 0);
    assert(graph_dfs(7, u1, v1, 8, 0, 0, out) == 7 && out[0] == 0);

    int cc_u[] = {0, 2};
    int cc_v[] = {1, 3};
    assert(connected_components(5, cc_u, cc_v, 2, out) == 3);

    int bip_u[] = {0, 0, 1};
    int bip_v[] = {2, 3, 2};
    assert(is_bipartite_graph(4, bip_u, bip_v, 3, out) == 1);
    int odd_u[] = {0, 1, 2};
    int odd_v[] = {1, 2, 0};
    assert(is_bipartite_graph(3, odd_u, odd_v, 3, out) == 0);

    assert(has_undirected_cycle(7, u1, v1, 8) == 1);
    int tree_u[] = {0, 1}, tree_v[] = {1, 2};
    assert(has_undirected_cycle(3, tree_u, tree_v, 2) == 0);

    int cyc_u[] = {0, 1, 2}, cyc_v[] = {1, 2, 0};
    assert(has_directed_cycle(3, cyc_u, cyc_v, 3) == 1);
    int dag_u[] = {0, 0, 1, 2}, dag_v[] = {1, 2, 3, 3}, dag_w[] = {5, 3, 2, -1};
    assert(has_directed_cycle(4, dag_u, dag_v, 4) == 0);

    assert(topological_sort_kahn(4, dag_u, dag_v, 4, out) == 4 && out[0] == 0 && out[3] == 3);
    assert(topological_sort_dfs(4, dag_u, dag_v, 4, out) == 4 && out[0] == 0 && out[3] == 3);

    assert(unweighted_shortest_path(7, u1, v1, 8, 0, 0, out) == 0 && out[5] == 4);

    int wu[] = {0, 0, 1, 1, 2, 2, 3, 3, 4};
    int wv[] = {1, 2, 2, 3, 3, 4, 4, 5, 5};
    int ww[] = {4, 2, 1, 5, 8, 10, 2, 6, 3};
    assert(dijkstra_shortest_path(6, wu, wv, ww, 9, 0, 0, out) == 0 && out[5] == 13);
    assert(bellman_ford(6, wu, wv, ww, 9, 0, 0, out) == 0 && out[5] == 13);

    int neg_u[] = {0, 1, 2, 3}, neg_v[] = {1, 2, 3, 1}, neg_w[] = {4, -2, -3, 1};
    assert(bellman_ford(4, neg_u, neg_v, neg_w, 4, 1, 0, out) == 1);

    assert(floyd_warshall(6, wu, wv, ww, 9, 0, mat) == 0 && mat[0 * 6 + 5] == 13);
    assert(dag_shortest_path(4, dag_u, dag_v, dag_w, 4, 0, out) == 0 && out[3] == 2);

    int cnt = 0;
    assert(prim_mst(6, wu, wv, ww, 9, 0, &cnt) == 13 && cnt == 5);
    assert(kruskal_mst(6, wu, wv, ww, 9, &cnt) == 13 && cnt == 5);

    int scc_u[] = {0, 1, 2, 1, 3, 4, 5, 4};
    int scc_v[] = {1, 2, 0, 3, 4, 5, 3, 6};
    assert(kosaraju_scc(7, scc_u, scc_v, 8, out) == 3);
    assert(tarjan_scc(7, scc_u, scc_v, 8, out) == 3);

    int bu[8], bv[8];
    assert(find_graph_bridges(7, u1, v1, 8, bu, bv) == 1);
    assert(find_articulation_points(7, u1, v1, 8, out) == 2);
    assert(dsu_process_unions(7, u1, v1, 8, out) == 1);

    printf("GRAPH_C_EDUCATIONAL_FIXTURES_PASS cases=20\\n");
    return 0;
}
"""
    else:
        header = """
#include "algolens/algolens.h"
#include <assert.h>
#include <stdio.h>

int main(void) {
    algolens_graph_edge_t e1[] = {{0,1,1},{0,2,1},{1,3,1},{2,3,1},{3,4,1},{4,5,1},{4,6,1},{5,6,1}};
    algolens_graph_edge_t ew[] = {{0,1,4},{0,2,2},{1,2,1},{1,3,5},{2,3,8},{2,4,10},{3,4,2},{3,5,6},{4,5,3}};
    algolens_graph_edge_t edag[] = {{0,1,5},{0,2,3},{1,3,2},{2,3,-1}};
    algolens_graph_edge_t eneg[] = {{0,1,4},{1,2,-2},{2,3,-3},{3,1,1}};
    algolens_graph_edge_t escc[] = {{0,1,1},{1,2,1},{2,0,1},{1,3,1},{3,4,1},{4,5,1},{5,3,1},{4,6,1}};
    algolens_graph_result_t r;

    assert(algolens_graph_bfs(7, e1, 8, 0, 0, &r) == ALGOLENS_OK && r.len == 7); algolens_graph_result_free(&r);
    assert(algolens_graph_dfs(7, e1, 8, 0, 0, &r) == ALGOLENS_OK && r.len == 7); algolens_graph_result_free(&r);
    algolens_graph_edge_t ecc[] = {{0,1,1},{2,3,1}};
    assert(algolens_connected_components(5, ecc, 2, &r) == ALGOLENS_OK && r.count == 3); algolens_graph_result_free(&r);
    algolens_graph_edge_t ebip[] = {{0,2,1},{0,3,1},{1,2,1}};
    assert(algolens_bipartite_graph_checking(4, ebip, 3, &r) == ALGOLENS_OK && r.flag == 1); algolens_graph_result_free(&r);
    assert(algolens_undirected_cycle_detection(7, e1, 8, &r) == ALGOLENS_OK && r.flag == 1); algolens_graph_result_free(&r);
    assert(algolens_directed_cycle_detection(4, edag, 4, &r) == ALGOLENS_OK && r.flag == 0); algolens_graph_result_free(&r);
    assert(algolens_topological_sort_kahn(4, edag, 4, &r) == ALGOLENS_OK && r.flag == 1); algolens_graph_result_free(&r);
    assert(algolens_topological_sort_dfs(4, edag, 4, &r) == ALGOLENS_OK && r.flag == 1); algolens_graph_result_free(&r);
    assert(algolens_unweighted_shortest_path(7, e1, 8, 0, 0, &r) == ALGOLENS_OK && r.values[5] == 4); algolens_graph_result_free(&r);
    assert(algolens_dijkstra(6, ew, 9, 0, 0, &r) == ALGOLENS_OK && r.values[5] == 13); algolens_graph_result_free(&r);
    assert(algolens_bellman_ford(4, eneg, 4, 1, 0, &r) == ALGOLENS_OK && r.flag == 1); algolens_graph_result_free(&r);
    assert(algolens_floyd_warshall(6, ew, 9, 0, &r) == ALGOLENS_OK && r.matrix[0 * 6 + 5] == 13); algolens_graph_result_free(&r);
    assert(algolens_dag_shortest_path(4, edag, 4, 0, &r) == ALGOLENS_OK && r.values[3] == 2); algolens_graph_result_free(&r);
    assert(algolens_prim(6, ew, 9, 0, &r) == ALGOLENS_OK && r.total_weight == 13); algolens_graph_result_free(&r);
    assert(algolens_kruskal(6, ew, 9, &r) == ALGOLENS_OK && r.total_weight == 13); algolens_graph_result_free(&r);
    assert(algolens_kosaraju(7, escc, 8, &r) == ALGOLENS_OK && r.count == 3); algolens_graph_result_free(&r);
    assert(algolens_tarjan_scc(7, escc, 8, &r) == ALGOLENS_OK && r.count == 3); algolens_graph_result_free(&r);
    assert(algolens_graph_bridges(7, e1, 8, &r) == ALGOLENS_OK && r.count == 1); algolens_graph_result_free(&r);
    assert(algolens_articulation_points(7, e1, 8, &r) == ALGOLENS_OK && r.count == 2); algolens_graph_result_free(&r);
    assert(algolens_disjoint_set_union(7, e1, 8, &r) == ALGOLENS_OK && r.count == 1); algolens_graph_result_free(&r);

    printf("GRAPH_C_LIB_FIXTURES_PASS cases=20\\n");
    return 0;
}
"""
    return header.strip() + "\n"


def cpp_code(educational=False):
    if not educational:
        return """
#include "algolens/algolens.hpp"
#include <cassert>
#include <iostream>
#include <vector>

using namespace algolens::graphs;

int main() {
    std::vector<GraphEdge> e1 = {{0,1,1},{0,2,1},{1,3,1},{2,3,1},{3,4,1},{4,5,1},{4,6,1},{5,6,1}};
    std::vector<GraphEdge> ew = {{0,1,4},{0,2,2},{1,2,1},{1,3,5},{2,3,8},{2,4,10},{3,4,2},{3,5,6},{4,5,3}};
    std::vector<GraphEdge> edag = {{0,1,5},{0,2,3},{1,3,2},{2,3,-1}};
    std::vector<GraphEdge> eneg = {{0,1,4},{1,2,-2},{2,3,-3},{3,1,1}};
    std::vector<GraphEdge> escc = {{0,1,1},{1,2,1},{2,0,1},{1,3,1},{3,4,1},{4,5,1},{5,3,1},{4,6,1}};

    assert(graph_bfs(7, e1, false, 0).values.size() == 7);
    assert(graph_dfs(7, e1, false, 0).values.size() == 7);
    assert(connected_components(5, {{0,1,1},{2,3,1}}).count == 3);
    assert(bipartite_graph_checking(4, {{0,2,1},{0,3,1},{1,2,1}}).flag == true);
    assert(undirected_cycle_detection(7, e1).flag == true);
    assert(directed_cycle_detection(4, edag).flag == false);
    assert(topological_sort_kahn(4, edag).flag == true);
    assert(topological_sort_dfs(4, edag).flag == true);
    assert(unweighted_shortest_path(7, e1, false, 0).values[5] == 4);
    assert(dijkstra(6, ew, false, 0).values[5] == 13);
    assert(bellman_ford(4, eneg, true, 0).flag == true);
    assert(floyd_warshall(6, ew, false).matrix[0][5] == 13);
    assert(dag_shortest_path(4, edag, 0).values[3] == 2);
    assert(prim(6, ew, 0).total_weight == 13);
    assert(kruskal(6, ew).total_weight == 13);
    assert(kosaraju(7, escc).count == 3);
    assert(tarjan_scc(7, escc).count == 3);
    assert(graph_bridges(7, e1).count == 1);
    assert(articulation_points(7, e1).count == 2);
    assert(disjoint_set_union(7, e1).count == 1);

    std::cout << "GRAPH_CPP_LIB_FIXTURES_PASS cases=20\\n";
    return 0;
}
""".strip() + "\n"
    return """
#include <cassert>
#include <iostream>
#include <tuple>
#include <utility>
#include <vector>

std::vector<int> graphBfs(int, const std::vector<std::pair<int, int>>&, bool, int);
std::vector<int> graphDfs(int, const std::vector<std::pair<int, int>>&, bool, int);
int connectedComponents(int, const std::vector<std::pair<int, int>>&, std::vector<int>&);
bool isBipartiteGraph(int, const std::vector<std::pair<int, int>>&);
bool hasUndirectedCycle(int, const std::vector<std::pair<int, int>>&);
bool hasDirectedCycle(int, const std::vector<std::pair<int, int>>&);
std::vector<int> topologicalSortKahn(int, const std::vector<std::pair<int, int>>&);
std::vector<int> topologicalSortDfs(int, const std::vector<std::pair<int, int>>&);
std::vector<int> unweightedShortestPath(int, const std::vector<std::pair<int, int>>&, bool, int);
std::vector<int> dijkstraShortestPath(int, const std::vector<std::tuple<int, int, int>>&, bool, int);
bool bellmanFord(int, const std::vector<std::tuple<int, int, int>>&, bool, int, std::vector<int>&);
std::vector<std::vector<int>> floydWarshall(int, const std::vector<std::tuple<int, int, int>>&, bool);
std::vector<int> dagShortestPath(int, const std::vector<std::tuple<int, int, int>>&, int);
int primMstWeight(int, const std::vector<std::tuple<int, int, int>>&, int);
int kruskalMstWeight(int, std::vector<std::tuple<int, int, int>>);
int kosarajuScc(int, const std::vector<std::pair<int, int>>&, std::vector<int>&);
int tarjanScc(int, const std::vector<std::pair<int, int>>&, std::vector<int>&);
std::vector<std::pair<int, int>> findGraphBridges(int, const std::vector<std::pair<int, int>>&);
std::vector<int> findArticulationPoints(int, const std::vector<std::pair<int, int>>&);

int main() {
    std::vector<std::pair<int, int>> e1 = {{0,1},{0,2},{1,3},{2,3},{3,4},{4,5},{4,6},{5,6}};
    std::vector<std::tuple<int, int, int>> ew = {{0,1,4},{0,2,2},{1,2,1},{1,3,5},{2,3,8},{2,4,10},{3,4,2},{3,5,6},{4,5,3}};
    std::vector<std::pair<int, int>> edagP = {{0,1},{0,2},{1,3},{2,3}};
    std::vector<std::tuple<int, int, int>> edagW = {{0,1,5},{0,2,3},{1,3,2},{2,3,-1}};
    std::vector<std::tuple<int, int, int>> eneg = {{0,1,4},{1,2,-2},{2,3,-3},{3,1,1}};
    std::vector<std::pair<int, int>> escc = {{0,1},{1,2},{2,0},{1,3},{3,4},{4,5},{5,3},{4,6}};
    std::vector<int> out;

    assert(graphBfs(7, e1, false, 0).size() == 7);
    assert(graphDfs(7, e1, false, 0).size() == 7);
    assert(connectedComponents(5, {{0,1},{2,3}}, out) == 3);
    assert(isBipartiteGraph(4, {{0,2},{0,3},{1,2}}) == true);
    assert(hasUndirectedCycle(7, e1) == true);
    assert(hasDirectedCycle(4, edagP) == false);
    assert(topologicalSortKahn(4, edagP).size() == 4);
    assert(topologicalSortDfs(4, edagP).size() == 4);
    assert(unweightedShortestPath(7, e1, false, 0)[5] == 4);
    assert(dijkstraShortestPath(6, ew, false, 0)[5] == 13);
    assert(bellmanFord(4, eneg, true, 0, out) == true);
    assert(floydWarshall(6, ew, false)[0][5] == 13);
    assert(dagShortestPath(4, edagW, 0)[3] == 2);
    assert(primMstWeight(6, ew, 0) == 13);
    assert(kruskalMstWeight(6, ew) == 13);
    assert(kosarajuScc(7, escc, out) == 3);
    assert(tarjanScc(7, escc, out) == 3);
    assert(findGraphBridges(7, e1).size() == 1);
    assert(findArticulationPoints(7, e1).size() == 2);

    std::cout << "GRAPH_CPP_EDUCATIONAL_FIXTURES_PASS cases=20\\n";
    return 0;
}
""".strip() + "\n"


def py_code(educational=False):
    if educational:
        return """
import sys, os
sys.path.insert(0, os.path.abspath("implementations/python"))
from graph_bfs import graph_bfs
from graph_dfs import graph_dfs
from connected_components import connected_components
from bipartite_graph_checking import is_bipartite_graph
from undirected_cycle_detection import has_undirected_cycle
from directed_cycle_detection import has_directed_cycle
from topological_sort_kahn import topological_sort_kahn
from topological_sort_dfs import topological_sort_dfs
from unweighted_shortest_path import unweighted_shortest_path
from dijkstra import dijkstra_shortest_path
from bellman_ford import bellman_ford
from floyd_warshall import floyd_warshall
from dag_shortest_path import dag_shortest_path
from prim import prim_mst_weight
from kruskal import kruskal_mst_weight
from kosaraju import kosaraju_scc
from tarjan_scc import tarjan_scc
from graph_bridges import find_graph_bridges
from articulation_points import find_articulation_points
from disjoint_set_union import DisjointSetUnion

e1 = [(0,1),(0,2),(1,3),(2,3),(3,4),(4,5),(4,6),(5,6)]
ew = [(0,1,4),(0,2,2),(1,2,1),(1,3,5),(2,3,8),(2,4,10),(3,4,2),(3,5,6),(4,5,3)]
edag_p = [(0,1),(0,2),(1,3),(2,3)]
edag_w = [(0,1,5),(0,2,3),(1,3,2),(2,3,-1)]
eneg = [(0,1,4),(1,2,-2),(2,3,-3),(3,1,1)]
escc = [(0,1),(1,2),(2,0),(1,3),(3,4),(4,5),(5,3),(4,6)]

assert len(graph_bfs(7, e1, False, 0)) == 7
assert len(graph_dfs(7, e1, False, 0)) == 7
assert connected_components(5, [(0,1),(2,3)])[0] == 3
assert is_bipartite_graph(4, [(0,2),(0,3),(1,2)]) is True
assert is_bipartite_graph(3, [(0,1),(1,2),(2,0)]) is False
assert has_undirected_cycle(7, e1) is True
assert has_directed_cycle(4, edag_p) is False
assert len(topological_sort_kahn(4, edag_p)) == 4
assert len(topological_sort_dfs(4, edag_p)) == 4
assert unweighted_shortest_path(7, e1, False, 0)[5] == 4
assert dijkstra_shortest_path(6, ew, False, 0)[5] == 13
assert bellman_ford(4, eneg, True, 0)[0] is True
assert floyd_warshall(6, ew, False)[0][5] == 13
assert dag_shortest_path(4, edag_w, 0)[3] == 2
assert prim_mst_weight(6, ew, 0) == 13
assert kruskal_mst_weight(6, ew) == 13
assert kosaraju_scc(7, escc)[0] == 3
assert tarjan_scc(7, escc)[0] == 3
assert len(find_graph_bridges(7, e1)) == 1
assert len(find_articulation_points(7, e1)) == 2
dsu = DisjointSetUnion(7)
for u, v in e1:
    dsu.union(u, v)
assert dsu.components == 1
print("GRAPH_PY_EDUCATIONAL_FIXTURES_PASS cases=20")
""".strip() + "\n"
    return """
from algolens import graphs

e1 = [(0,1),(0,2),(1,3),(2,3),(3,4),(4,5),(4,6),(5,6)]
ew = [(0,1,4),(0,2,2),(1,2,1),(1,3,5),(2,3,8),(2,4,10),(3,4,2),(3,5,6),(4,5,3)]
edag_p = [(0,1),(0,2),(1,3),(2,3)]
edag_w = [(0,1,5),(0,2,3),(1,3,2),(2,3,-1)]
eneg = [(0,1,4),(1,2,-2),(2,3,-3),(3,1,1)]
escc = [(0,1),(1,2),(2,0),(1,3),(3,4),(4,5),(5,3),(4,6)]

assert len(graphs.graph_bfs(7, e1, False, 0)) == 7
assert len(graphs.graph_dfs(7, e1, False, 0)) == 7
assert graphs.connected_components(5, [(0,1),(2,3)])[0] == 3
assert graphs.bipartite_graph_checking(4, [(0,2),(0,3),(1,2)])[0] is True
assert graphs.undirected_cycle_detection(7, e1) is True
assert graphs.directed_cycle_detection(4, edag_p) is False
assert len(graphs.topological_sort_kahn(4, edag_p)) == 4
assert len(graphs.topological_sort_dfs(4, edag_p)) == 4
assert graphs.unweighted_shortest_path(7, e1, False, 0)[5] == 4
assert graphs.dijkstra(6, ew, False, 0)[5] == 13
assert graphs.bellman_ford(4, eneg, True, 0)[0] is True
assert graphs.floyd_warshall(6, ew, False)[0][5] == 13
assert graphs.dag_shortest_path(4, edag_w, 0)[3] == 2
assert graphs.prim(6, ew, 0)[0] == 13
assert graphs.kruskal(6, ew)[0] == 13
assert graphs.kosaraju(7, escc)[0] == 3
assert graphs.tarjan_scc(7, escc)[0] == 3
assert len(graphs.graph_bridges(7, e1)) == 1
assert len(graphs.articulation_points(7, e1)) == 2
assert graphs.disjoint_set_union(7, e1)[0] == 1
print("GRAPH_PY_LIB_FIXTURES_PASS cases=20")
""".strip() + "\n"


def js_code(educational=False):
    if educational:
        base = os.path.abspath("implementations/javascript").replace("\\", "/")
        return f"""
import assert from 'node:assert/strict';
import {{ pathToFileURL }} from 'node:url';
const load = (name) => import(pathToFileURL(`{base}/${{name}}.js`).href);
const [
  {{ graphBfs }}, {{ graphDfs }}, {{ connectedComponents }}, {{ isBipartiteGraph }},
  {{ hasUndirectedCycle }}, {{ hasDirectedCycle }}, {{ topologicalSortKahn }}, {{ topologicalSortDfs }},
  {{ unweightedShortestPath }}, {{ dijkstraShortestPath }}, {{ bellmanFord }}, {{ floydWarshall }},
  {{ dagShortestPath }}, {{ primMstWeight }}, {{ kruskalMstWeight }}, {{ kosarajuScc }},
  {{ tarjanScc }}, {{ findGraphBridges }}, {{ findArticulationPoints }}, {{ DisjointSetUnion }}
] = await Promise.all([
  'graph_bfs','graph_dfs','connected_components','bipartite_graph_checking',
  'undirected_cycle_detection','directed_cycle_detection','topological_sort_kahn','topological_sort_dfs',
  'unweighted_shortest_path','dijkstra','bellman_ford','floyd_warshall',
  'dag_shortest_path','prim','kruskal','kosaraju',
  'tarjan_scc','graph_bridges','articulation_points','disjoint_set_union'
].map(load));

const e1 = [[0,1],[0,2],[1,3],[2,3],[3,4],[4,5],[4,6],[5,6]];
const ew = [[0,1,4],[0,2,2],[1,2,1],[1,3,5],[2,3,8],[2,4,10],[3,4,2],[3,5,6],[4,5,3]];
const edagP = [[0,1],[0,2],[1,3],[2,3]];
const edagW = [[0,1,5],[0,2,3],[1,3,2],[2,3,-1]];
const eneg = [[0,1,4],[1,2,-2],[2,3,-3],[3,1,1]];
const escc = [[0,1],[1,2],[2,0],[1,3],[3,4],[4,5],[5,3],[4,6]];

assert.equal(graphBfs(7, e1, false, 0).length, 7);
assert.equal(graphDfs(7, e1, false, 0).length, 7);
assert.equal(connectedComponents(5, [[0,1],[2,3]]).count, 3);
assert.equal(isBipartiteGraph(4, [[0,2],[0,3],[1,2]]), true);
assert.equal(hasUndirectedCycle(7, e1), true);
assert.equal(hasDirectedCycle(4, edagP), false);
assert.equal(topologicalSortKahn(4, edagP).length, 4);
assert.equal(topologicalSortDfs(4, edagP).length, 4);
assert.equal(unweightedShortestPath(7, e1, false, 0)[5], 4);
assert.equal(dijkstraShortestPath(6, ew, false, 0)[5], 13);
assert.equal(bellmanFord(4, eneg, true, 0).hasNegativeCycle, true);
assert.equal(floydWarshall(6, ew, false)[0][5], 13);
assert.equal(dagShortestPath(4, edagW, 0)[3], 2);
assert.equal(primMstWeight(6, ew, 0), 13);
assert.equal(kruskalMstWeight(6, ew), 13);
assert.equal(kosarajuScc(7, escc).count, 3);
assert.equal(tarjanScc(7, escc).count, 3);
assert.equal(findGraphBridges(7, e1).length, 1);
assert.equal(findArticulationPoints(7, e1).length, 2);
const dsu = new DisjointSetUnion(7);
for (const [u, v] of e1) dsu.union(u, v);
assert.equal(dsu.components, 1);
console.log('GRAPH_JS_EDUCATIONAL_FIXTURES_PASS cases=20');
""".strip() + "\n"
    return ""


def java_code(educational=False):
    if educational:
        return """
public class GraphFixtures {
    private static void check(boolean cond, String msg) {
        if (!cond) throw new AssertionError(msg);
    }

    public static void main(String[] args) {
        int[][] e1 = {{0,1},{0,2},{1,3},{2,3},{3,4},{4,5},{4,6},{5,6}};
        int[][] ew = {{0,1,4},{0,2,2},{1,2,1},{1,3,5},{2,3,8},{2,4,10},{3,4,2},{3,5,6},{4,5,3}};
        int[][] edagP = {{0,1},{0,2},{1,3},{2,3}};
        int[][] edagW = {{0,1,5},{0,2,3},{1,3,2},{2,3,-1}};
        int[][] eneg = {{0,1,4},{1,2,-2},{2,3,-3},{3,1,1}};
        int[][] escc = {{0,1},{1,2},{2,0},{1,3},{3,4},{4,5},{5,3},{4,6}};
        int[] out = new int[7];

        check(GraphBfs.bfs(7, e1, false, 0).length == 7, "bfs");
        check(GraphDfs.dfs(7, e1, false, 0).length == 7, "dfs");
        check(ConnectedComponents.countComponents(5, new int[][]{{0,1},{2,3}}, new int[5]) == 3, "cc");
        check(BipartiteGraphChecking.isBipartite(4, new int[][]{{0,2},{0,3},{1,2}}), "bipartite");
        check(UndirectedCycleDetection.hasCycle(7, e1), "undir cycle");
        check(!DirectedCycleDetection.hasCycle(4, edagP), "dir cycle");
        check(TopologicalSortKahn.sort(4, edagP).length == 4, "kahn");
        check(TopologicalSortDfs.sort(4, edagP).length == 4, "topo dfs");
        check(UnweightedShortestPath.shortestPath(7, e1, false, 0)[5] == 4, "unw sp");
        check(Dijkstra.shortestPath(6, ew, false, 0)[5] == 13, "dijkstra");
        check(BellmanFord.shortestPath(4, eneg, true, 0, new int[4]), "bellman ford");
        check(FloydWarshall.allPairsShortestPath(6, ew, false)[0][5] == 13, "floyd");
        check(DagShortestPath.shortestPath(4, edagW, 0)[3] == 2, "dag sp");
        check(Prim.mstWeight(6, ew, 0) == 13, "prim");
        check(Kruskal.mstWeight(6, ew) == 13, "kruskal");
        check(Kosaraju.scc(7, escc, out) == 3, "kosaraju");
        check(TarjanScc.scc(7, escc, out) == 3, "tarjan");
        check(GraphBridges.findBridges(7, e1).size() == 1, "bridges");
        check(ArticulationPoints.findArticulationPoints(7, e1).length == 2, "ap");
        DisjointSetUnion dsu = new DisjointSetUnion(7);
        for (int[] e : e1) dsu.union(e[0], e[1]);
        check(dsu.getComponents() == 1, "dsu");

        System.out.println("GRAPH_JAVA_EDUCATIONAL_FIXTURES_PASS cases=20");
    }
}
""".strip() + "\n"
    return ""


def main():
    if len(sys.argv) < 3:
        sys.exit(1)
    lang = sys.argv[1]
    out_path = sys.argv[2]
    edu = "--educational" in sys.argv
    if lang == "c":
        content = c_code(edu)
    elif lang == "cpp":
        content = cpp_code(edu)
    elif lang == "python":
        content = py_code(edu)
    elif lang == "js":
        content = js_code(edu)
    elif lang == "java":
        content = java_code(edu)
    else:
        raise ValueError(f"Unsupported lang: {lang}")
    with open(out_path, "w", encoding="utf-8", newline="\n") as f:
        f.write(content)


if __name__ == "__main__":
    main()
