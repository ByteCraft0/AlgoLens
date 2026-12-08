#include <utility>
#include <vector>

static bool undirCycleDfs(int u, int parent, const std::vector<std::vector<int>>& adj, std::vector<bool>& vis) {
    vis[u] = true;
    for (int v : adj[u]) {
        if (!vis[v]) {
            if (undirCycleDfs(v, u, adj, vis)) return true;
        } else if (v != parent) {
            return true;
        }
    }
    return false;
}

bool hasUndirectedCycle(int n, const std::vector<std::pair<int, int>>& edges) {
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.first].push_back(e.second);
        adj[e.second].push_back(e.first);
    }
    std::vector<bool> vis(n, false);
    for (int i = 0; i < n; ++i) {
        if (!vis[i] && undirCycleDfs(i, -1, adj, vis)) return true;
    }
    return false;
}
