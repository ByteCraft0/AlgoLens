#include <utility>
#include <vector>

static void ccDfs(int u, int compId, const std::vector<std::vector<int>>& adj, std::vector<int>& comp) {
    comp[u] = compId;
    for (int v : adj[u]) {
        if (comp[v] == -1) ccDfs(v, compId, adj, comp);
    }
}

int connectedComponents(int n, const std::vector<std::pair<int, int>>& edges, std::vector<int>& outComp) {
    outComp.assign(n, -1);
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.first].push_back(e.second);
        adj[e.second].push_back(e.first);
    }
    int count = 0;
    for (int i = 0; i < n; ++i) {
        if (outComp[i] == -1) ccDfs(i, count++, adj, outComp);
    }
    return count;
}
