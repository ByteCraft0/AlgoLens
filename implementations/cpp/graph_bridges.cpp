#include <algorithm>
#include <utility>
#include <vector>

static void bridgeDfs(int u, int parent, const std::vector<std::vector<int>>& adj, int& timer,
                      std::vector<int>& disc, std::vector<int>& low, std::vector<std::pair<int, int>>& bridges) {
    disc[u] = low[u] = ++timer;
    for (int v : adj[u]) {
        if (v == parent) continue;
        if (!disc[v]) {
            bridgeDfs(v, u, adj, timer, disc, low, bridges);
            low[u] = std::min(low[u], low[v]);
            if (low[v] > disc[u]) bridges.push_back({u, v});
        } else {
            low[u] = std::min(low[u], disc[v]);
        }
    }
}

std::vector<std::pair<int, int>> findGraphBridges(int n, const std::vector<std::pair<int, int>>& edges) {
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.first].push_back(e.second);
        adj[e.second].push_back(e.first);
    }
    std::vector<int> disc(n, 0), low(n, 0);
    std::vector<std::pair<int, int>> bridges;
    int timer = 0;
    for (int i = 0; i < n; ++i) {
        if (!disc[i]) bridgeDfs(i, -1, adj, timer, disc, low, bridges);
    }
    return bridges;
}
