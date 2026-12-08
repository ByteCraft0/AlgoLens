#include <utility>
#include <vector>

static bool dirCycleDfs(int u, const std::vector<std::vector<int>>& adj, std::vector<int>& state) {
    state[u] = 1;
    for (int v : adj[u]) {
        if (state[v] == 1) return true;
        if (state[v] == 0 && dirCycleDfs(v, adj, state)) return true;
    }
    state[u] = 2;
    return false;
}

bool hasDirectedCycle(int n, const std::vector<std::pair<int, int>>& edges) {
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) adj[e.first].push_back(e.second);
    std::vector<int> state(n, 0);
    for (int i = 0; i < n; ++i) {
        if (state[i] == 0 && dirCycleDfs(i, adj, state)) return true;
    }
    return false;
}
