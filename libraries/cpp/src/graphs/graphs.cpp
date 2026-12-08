#include "algolens/graphs.hpp"
#include <algorithm>
#include <functional>
#include <limits>
#include <queue>
#include <stdexcept>
#include <utility>

namespace algolens {
namespace graphs {

static void validate_edges(int n, const std::vector<GraphEdge>& edges) {
    if (n <= 0) throw std::invalid_argument("n must be positive");
    for (const auto& e : edges) {
        if (e.u < 0 || e.u >= n || e.v < 0 || e.v >= n) {
            throw std::invalid_argument("edge endpoint out of range");
        }
    }
}

GraphResult graph_bfs(int n, const std::vector<GraphEdge>& edges, bool directed, int source) {
    validate_edges(n, edges);
    if (source < 0 || source >= n) throw std::invalid_argument("source out of range");
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.u].push_back(e.v);
        if (!directed && e.u != e.v) adj[e.v].push_back(e.u);
    }
    for (auto& list : adj) std::sort(list.begin(), list.end());
    GraphResult res;
    std::vector<bool> vis(n, false);
    std::queue<int> q;
    vis[source] = true;
    q.push(source);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        res.values.push_back(u);
        for (int v : adj[u]) {
            if (!vis[v]) {
                vis[v] = true;
                q.push(v);
            }
        }
    }
    res.count = static_cast<int>(res.values.size());
    return res;
}

static void dfs_rec(int u, const std::vector<std::vector<int>>& adj, std::vector<bool>& vis, std::vector<int>& order) {
    vis[u] = true;
    order.push_back(u);
    for (int v : adj[u]) if (!vis[v]) dfs_rec(v, adj, vis, order);
}

GraphResult graph_dfs(int n, const std::vector<GraphEdge>& edges, bool directed, int source) {
    validate_edges(n, edges);
    if (source < 0 || source >= n) throw std::invalid_argument("source out of range");
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.u].push_back(e.v);
        if (!directed && e.u != e.v) adj[e.v].push_back(e.u);
    }
    for (auto& list : adj) std::sort(list.begin(), list.end());
    GraphResult res;
    std::vector<bool> vis(n, false);
    dfs_rec(source, adj, vis, res.values);
    res.count = static_cast<int>(res.values.size());
    return res;
}

static void cc_rec(int u, int cid, const std::vector<std::vector<int>>& adj, std::vector<int>& comp) {
    comp[u] = cid;
    for (int v : adj[u]) if (comp[v] == -1) cc_rec(v, cid, adj, comp);
}

GraphResult connected_components(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.u].push_back(e.v);
        adj[e.v].push_back(e.u);
    }
    GraphResult res;
    res.values.assign(n, -1);
    for (int i = 0; i < n; ++i) {
        if (res.values[i] == -1) cc_rec(i, res.count++, adj, res.values);
    }
    return res;
}

GraphResult bipartite_graph_checking(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.u].push_back(e.v);
        adj[e.v].push_back(e.u);
    }
    GraphResult res;
    res.values.assign(n, -1);
    res.flag = true;
    for (int s = 0; s < n && res.flag; ++s) {
        if (res.values[s] != -1) continue;
        res.values[s] = 0;
        std::queue<int> q;
        q.push(s);
        while (!q.empty() && res.flag) {
            int u = q.front();
            q.pop();
            for (int v : adj[u]) {
                if (res.values[v] == -1) {
                    res.values[v] = 1 - res.values[u];
                    q.push(v);
                } else if (res.values[v] == res.values[u]) {
                    res.flag = false;
                    break;
                }
            }
        }
    }
    return res;
}

static bool undir_cycle(int u, int p, const std::vector<std::vector<int>>& adj, std::vector<bool>& vis) {
    vis[u] = true;
    for (int v : adj[u]) {
        if (!vis[v]) { if (undir_cycle(v, u, adj, vis)) return true; }
        else if (v != p) return true;
    }
    return false;
}

GraphResult undirected_cycle_detection(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) { adj[e.u].push_back(e.v); adj[e.v].push_back(e.u); }
    std::vector<bool> vis(n, false);
    GraphResult res;
    for (int i = 0; i < n; ++i) {
        if (!vis[i] && undir_cycle(i, -1, adj, vis)) { res.flag = true; break; }
    }
    return res;
}

static bool dir_cycle(int u, const std::vector<std::vector<int>>& adj, std::vector<int>& st) {
    st[u] = 1;
    for (int v : adj[u]) {
        if (st[v] == 1) return true;
        if (st[v] == 0 && dir_cycle(v, adj, st)) return true;
    }
    st[u] = 2;
    return false;
}

GraphResult directed_cycle_detection(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) adj[e.u].push_back(e.v);
    std::vector<int> st(n, 0);
    GraphResult res;
    for (int i = 0; i < n; ++i) {
        if (st[i] == 0 && dir_cycle(i, adj, st)) { res.flag = true; break; }
    }
    return res;
}

GraphResult topological_sort_kahn(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    std::vector<int> indeg(n, 0);
    for (const auto& e : edges) { adj[e.u].push_back(e.v); indeg[e.v]++; }
    std::queue<int> q;
    for (int i = 0; i < n; ++i) if (indeg[i] == 0) q.push(i);
    GraphResult res;
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        res.values.push_back(u);
        for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);
    }
    res.flag = (static_cast<int>(res.values.size()) == n);
    res.count = static_cast<int>(res.values.size());
    return res;
}

static bool topo_dfs(int u, const std::vector<std::vector<int>>& adj, std::vector<int>& st, std::vector<int>& post) {
    st[u] = 1;
    for (int v : adj[u]) {
        if (st[v] == 1) return false;
        if (st[v] == 0 && !topo_dfs(v, adj, st, post)) return false;
    }
    st[u] = 2;
    post.push_back(u);
    return true;
}

GraphResult topological_sort_dfs(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) adj[e.u].push_back(e.v);
    std::vector<int> st(n, 0), post;
    GraphResult res;
    for (int i = 0; i < n; ++i) {
        if (st[i] == 0 && !topo_dfs(i, adj, st, post)) return res;
    }
    std::reverse(post.begin(), post.end());
    res.values = std::move(post);
    res.flag = true;
    res.count = n;
    return res;
}

GraphResult unweighted_shortest_path(int n, const std::vector<GraphEdge>& edges, bool directed, int source) {
    validate_edges(n, edges);
    if (source < 0 || source >= n) throw std::invalid_argument("source out of range");
    const int INF = std::numeric_limits<int>::max();
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.u].push_back(e.v);
        if (!directed && e.u != e.v) adj[e.v].push_back(e.u);
    }
    GraphResult res;
    res.values.assign(n, INF);
    res.values[source] = 0;
    std::queue<int> q;
    q.push(source);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (res.values[v] == INF) {
                res.values[v] = res.values[u] + 1;
                q.push(v);
            }
        }
    }
    return res;
}

GraphResult dijkstra(int n, const std::vector<GraphEdge>& edges, bool directed, int source) {
    validate_edges(n, edges);
    if (source < 0 || source >= n) throw std::invalid_argument("source out of range");
    std::vector<std::vector<std::pair<int, int>>> adj(n);
    for (const auto& e : edges) {
        if (e.weight < 0) throw std::invalid_argument("negative edge weight");
        adj[e.u].push_back({e.v, e.weight});
        if (!directed && e.u != e.v) adj[e.v].push_back({e.u, e.weight});
    }
    const int INF = std::numeric_limits<int>::max();
    GraphResult res;
    res.values.assign(n, INF);
    res.values[source] = 0;
    using P = std::pair<int, int>;
    std::priority_queue<P, std::vector<P>, std::greater<P>> pq;
    pq.push({0, source});
    while (!pq.empty()) {
        P top = pq.top();
        pq.pop();
        int d = top.first, u = top.second;
        if (d > res.values[u]) continue;
        for (const auto& nb : adj[u]) {
            int v = nb.first, w = nb.second;
            if (res.values[u] + w < res.values[v]) {
                res.values[v] = res.values[u] + w;
                pq.push({res.values[v], v});
            }
        }
    }
    return res;
}

GraphResult bellman_ford(int n, const std::vector<GraphEdge>& edges, bool directed, int source) {
    validate_edges(n, edges);
    if (source < 0 || source >= n) throw std::invalid_argument("source out of range");
    const int INF = std::numeric_limits<int>::max();
    GraphResult res;
    res.values.assign(n, INF);
    res.values[source] = 0;
    for (int pass = 0; pass < n - 1; ++pass) {
        bool changed = false;
        for (const auto& e : edges) {
            if (res.values[e.u] != INF && res.values[e.u] + e.weight < res.values[e.v]) {
                res.values[e.v] = res.values[e.u] + e.weight;
                changed = true;
            }
            if (!directed && res.values[e.v] != INF && res.values[e.v] + e.weight < res.values[e.u]) {
                res.values[e.u] = res.values[e.v] + e.weight;
                changed = true;
            }
        }
        if (!changed) break;
    }
    for (const auto& e : edges) {
        if ((res.values[e.u] != INF && res.values[e.u] + e.weight < res.values[e.v]) ||
            (!directed && res.values[e.v] != INF && res.values[e.v] + e.weight < res.values[e.u])) {
            res.flag = true;
            break;
        }
    }
    return res;
}

GraphResult floyd_warshall(int n, const std::vector<GraphEdge>& edges, bool directed) {
    validate_edges(n, edges);
    const int INF = std::numeric_limits<int>::max();
    GraphResult res;
    res.matrix.assign(n, std::vector<int>(n, INF));
    for (int i = 0; i < n; ++i) res.matrix[i][i] = 0;
    for (const auto& e : edges) {
        res.matrix[e.u][e.v] = std::min(res.matrix[e.u][e.v], e.weight);
        if (!directed) res.matrix[e.v][e.u] = std::min(res.matrix[e.v][e.u], e.weight);
    }
    for (int k = 0; k < n; ++k) {
        for (int i = 0; i < n; ++i) {
            if (res.matrix[i][k] == INF) continue;
            for (int j = 0; j < n; ++j) {
                if (res.matrix[k][j] != INF && res.matrix[i][k] + res.matrix[k][j] < res.matrix[i][j]) {
                    res.matrix[i][j] = res.matrix[i][k] + res.matrix[k][j];
                }
            }
        }
    }
    for (int i = 0; i < n; ++i) if (res.matrix[i][i] < 0) res.flag = true;
    return res;
}

GraphResult dag_shortest_path(int n, const std::vector<GraphEdge>& edges, int source) {
    validate_edges(n, edges);
    if (source < 0 || source >= n) throw std::invalid_argument("source out of range");
    auto topo = topological_sort_kahn(n, edges);
    GraphResult res;
    if (!topo.flag) return res;
    const int INF = std::numeric_limits<int>::max();
    std::vector<std::vector<std::pair<int, int>>> adj(n);
    for (const auto& e : edges) adj[e.u].push_back({e.v, e.weight});
    res.values.assign(n, INF);
    res.values[source] = 0;
    res.flag = true;
    for (int u : topo.values) {
        if (res.values[u] == INF) continue;
        for (const auto& nb : adj[u]) {
            int v = nb.first, w = nb.second;
            if (res.values[u] + w < res.values[v]) res.values[v] = res.values[u] + w;
        }
    }
    return res;
}

GraphResult prim(int n, const std::vector<GraphEdge>& edges, int source) {
    validate_edges(n, edges);
    if (source < 0 || source >= n) throw std::invalid_argument("source out of range");
    std::vector<std::vector<std::pair<int, int>>> adj(n);
    for (const auto& e : edges) {
        adj[e.u].push_back({e.v, e.weight});
        if (e.u != e.v) adj[e.v].push_back({e.u, e.weight});
    }
    std::vector<bool> inMst(n, false);
    using P = std::pair<int, int>;
    std::priority_queue<P, std::vector<P>, std::greater<P>> pq;
    pq.push({0, source});
    GraphResult res;
    int visited = 0;
    while (!pq.empty()) {
        P top = pq.top();
        pq.pop();
        int w = top.first, u = top.second;
        if (inMst[u]) continue;
        inMst[u] = true;
        visited++;
        res.total_weight += w;
        for (const auto& nb : adj[u]) if (!inMst[nb.first]) pq.push({nb.second, nb.first});
    }
    res.count = visited > 0 ? visited - 1 : 0;
    res.flag = (visited == n);
    return res;
}

static int find_cpp(std::vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

GraphResult kruskal(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    auto sorted = edges;
    std::sort(sorted.begin(), sorted.end(), [](const GraphEdge& a, const GraphEdge& b) {
        return a.weight < b.weight;
    });
    std::vector<int> parent(n);
    for (int i = 0; i < n; ++i) parent[i] = i;
    GraphResult res;
    for (const auto& e : sorted) {
        int ru = find_cpp(parent, e.u);
        int rv = find_cpp(parent, e.v);
        if (ru != rv) {
            parent[rv] = ru;
            res.total_weight += e.weight;
            res.count++;
        }
    }
    res.flag = (res.count == n - 1);
    return res;
}

static void k_dfs1_cpp(int u, const std::vector<std::vector<int>>& adj, std::vector<bool>& vis, std::vector<int>& st) {
    vis[u] = true;
    for (int v : adj[u]) if (!vis[v]) k_dfs1_cpp(v, adj, vis, st);
    st.push_back(u);
}

static void k_dfs2_cpp(int u, int cid, const std::vector<std::vector<int>>& rev, std::vector<int>& comp) {
    comp[u] = cid;
    for (int v : rev[u]) if (comp[v] == -1) k_dfs2_cpp(v, cid, rev, comp);
}

GraphResult kosaraju(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n), rev(n);
    for (const auto& e : edges) { adj[e.u].push_back(e.v); rev[e.v].push_back(e.u); }
    std::vector<bool> vis(n, false);
    std::vector<int> st;
    for (int i = 0; i < n; ++i) if (!vis[i]) k_dfs1_cpp(i, adj, vis, st);
    GraphResult res;
    res.values.assign(n, -1);
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        if (res.values[u] == -1) k_dfs2_cpp(u, res.count++, rev, res.values);
    }
    return res;
}

static void t_dfs_cpp(int u, const std::vector<std::vector<int>>& adj, int& timer, int& sccCount,
                      std::vector<int>& disc, std::vector<int>& low, std::vector<bool>& onStack,
                      std::vector<int>& st, std::vector<int>& comp) {
    disc[u] = low[u] = ++timer;
    st.push_back(u);
    onStack[u] = true;
    for (int v : adj[u]) {
        if (!disc[v]) {
            t_dfs_cpp(v, adj, timer, sccCount, disc, low, onStack, st, comp);
            low[u] = std::min(low[u], low[v]);
        } else if (onStack[v]) {
            low[u] = std::min(low[u], disc[v]);
        }
    }
    if (low[u] == disc[u]) {
        while (!st.empty()) {
            int w = st.back();
            st.pop_back();
            onStack[w] = false;
            comp[w] = sccCount;
            if (w == u) break;
        }
        sccCount++;
    }
}

GraphResult tarjan_scc(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) adj[e.u].push_back(e.v);
    std::vector<int> disc(n, 0), low(n, 0), st;
    std::vector<bool> onStack(n, false);
    GraphResult res;
    res.values.assign(n, -1);
    int timer = 0;
    for (int i = 0; i < n; ++i) {
        if (!disc[i]) t_dfs_cpp(i, adj, timer, res.count, disc, low, onStack, st, res.values);
    }
    return res;
}

static void bridge_cpp(int u, int p, const std::vector<std::vector<int>>& adj, int& timer,
                       std::vector<int>& disc, std::vector<int>& low, int& count) {
    disc[u] = low[u] = ++timer;
    for (int v : adj[u]) {
        if (v == p) continue;
        if (!disc[v]) {
            bridge_cpp(v, u, adj, timer, disc, low, count);
            low[u] = std::min(low[u], low[v]);
            if (low[v] > disc[u]) count++;
        } else {
            low[u] = std::min(low[u], disc[v]);
        }
    }
}

GraphResult graph_bridges(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) { adj[e.u].push_back(e.v); adj[e.v].push_back(e.u); }
    std::vector<int> disc(n, 0), low(n, 0);
    GraphResult res;
    int timer = 0;
    for (int i = 0; i < n; ++i) if (!disc[i]) bridge_cpp(i, -1, adj, timer, disc, low, res.count);
    return res;
}

static void ap_cpp(int u, int p, const std::vector<std::vector<int>>& adj, int& timer,
                   std::vector<int>& disc, std::vector<int>& low, std::vector<int>& isAp) {
    disc[u] = low[u] = ++timer;
    int children = 0;
    for (int v : adj[u]) {
        if (v == p) continue;
        if (!disc[v]) {
            children++;
            ap_cpp(v, u, adj, timer, disc, low, isAp);
            low[u] = std::min(low[u], low[v]);
            if ((p == -1 && children > 1) || (p != -1 && low[v] >= disc[u])) isAp[u] = 1;
        } else {
            low[u] = std::min(low[u], disc[v]);
        }
    }
}

GraphResult articulation_points(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) { adj[e.u].push_back(e.v); adj[e.v].push_back(e.u); }
    std::vector<int> disc(n, 0), low(n, 0);
    GraphResult res;
    res.values.assign(n, 0);
    int timer = 0;
    for (int i = 0; i < n; ++i) if (!disc[i]) ap_cpp(i, -1, adj, timer, disc, low, res.values);
    for (int flag : res.values) if (flag) res.count++;
    return res;
}

GraphResult disjoint_set_union(int n, const std::vector<GraphEdge>& edges) {
    validate_edges(n, edges);
    GraphResult res;
    res.values.resize(n);
    std::vector<int> rank(n, 0);
    for (int i = 0; i < n; ++i) res.values[i] = i;
    res.count = n;
    for (const auto& e : edges) {
        int ru = find_cpp(res.values, e.u);
        int rv = find_cpp(res.values, e.v);
        if (ru != rv) {
            if (rank[ru] < rank[rv]) res.values[ru] = rv;
            else if (rank[ru] > rank[rv]) res.values[rv] = ru;
            else { res.values[rv] = ru; rank[ru]++; }
            res.count--;
        }
    }
    for (int i = 0; i < n; ++i) res.values[i] = find_cpp(res.values, i);
    return res;
}

} // namespace graphs
} // namespace algolens
