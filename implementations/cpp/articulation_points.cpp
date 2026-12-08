#include <algorithm>
#include <utility>
#include <vector>

static void apDfs(int u, int parent, const std::vector<std::vector<int>>& adj, int& timer,
                  std::vector<int>& disc, std::vector<int>& low, std::vector<bool>& isAp) {
    disc[u] = low[u] = ++timer;
    int children = 0;
    for (int v : adj[u]) {
        if (v == parent) continue;
        if (!disc[v]) {
            children++;
            apDfs(v, u, adj, timer, disc, low, isAp);
            low[u] = std::min(low[u], low[v]);
            if ((parent == -1 && children > 1) || (parent != -1 && low[v] >= disc[u])) {
                isAp[u] = true;
            }
        } else {
            low[u] = std::min(low[u], disc[v]);
        }
    }
}

std::vector<int> findArticulationPoints(int n, const std::vector<std::pair<int, int>>& edges) {
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.first].push_back(e.second);
        adj[e.second].push_back(e.first);
    }
    std::vector<int> disc(n, 0), low(n, 0), result;
    std::vector<bool> isAp(n, false);
    int timer = 0;
    for (int i = 0; i < n; ++i) {
        if (!disc[i]) apDfs(i, -1, adj, timer, disc, low, isAp);
    }
    for (int i = 0; i < n; ++i) if (isAp[i]) result.push_back(i);
    return result;
}
