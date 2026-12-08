#include <limits>
#include <queue>
#include <tuple>
#include <utility>
#include <vector>

std::vector<int> dagShortestPath(int n, const std::vector<std::tuple<int, int, int>>& edges, int source) {
    const int INF = std::numeric_limits<int>::max();
    std::vector<std::vector<std::pair<int, int>>> adj(n);
    std::vector<int> indeg(n, 0);
    for (const auto& edge : edges) {
        int u = std::get<0>(edge), v = std::get<1>(edge), w = std::get<2>(edge);
        adj[u].push_back({v, w});
        indeg[v]++;
    }
    std::queue<int> q;
    for (int i = 0; i < n; ++i) if (indeg[i] == 0) q.push(i);
    std::vector<int> topo;
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        topo.push_back(u);
        for (const auto& nb : adj[u]) {
            if (--indeg[nb.first] == 0) q.push(nb.first);
        }
    }
    if (static_cast<int>(topo.size()) != n) return {};
    std::vector<int> dist(n, INF);
    dist[source] = 0;
    for (int u : topo) {
        if (dist[u] == INF) continue;
        for (const auto& nb : adj[u]) {
            if (dist[u] + nb.second < dist[nb.first]) dist[nb.first] = dist[u] + nb.second;
        }
    }
    return dist;
}
