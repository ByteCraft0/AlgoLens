#include <utility>
#include <vector>

static void dfsVisit(int u, const std::vector<std::vector<int>>& adj, std::vector<bool>& vis, std::vector<int>& order) {
    vis[u] = true;
    order.push_back(u);
    for (int v : adj[u]) {
        if (!vis[v]) dfsVisit(v, adj, vis, order);
    }
}

std::vector<int> graphDfs(int n, const std::vector<std::pair<int, int>>& edges, bool directed, int source) {
    std::vector<int> order;
    if (n <= 0 || source < 0 || source >= n) return order;
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.first].push_back(e.second);
        if (!directed && e.first != e.second) adj[e.second].push_back(e.first);
    }
    std::vector<bool> vis(n, false);
    dfsVisit(source, adj, vis, order);
    return order;
}
