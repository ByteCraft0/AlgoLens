#include <functional>
#include <limits>
#include <queue>
#include <tuple>
#include <utility>
#include <vector>

std::vector<int> dijkstraShortestPath(int n, const std::vector<std::tuple<int, int, int>>& edges, bool directed, int source) {
    const int INF = std::numeric_limits<int>::max();
    std::vector<int> dist(n, INF);
    if (source < 0 || source >= n) return dist;
    std::vector<std::vector<std::pair<int, int>>> adj(n);
    for (const auto& edge : edges) {
        int u = std::get<0>(edge), v = std::get<1>(edge), w = std::get<2>(edge);
        if (w < 0) return {};
        adj[u].push_back({v, w});
        if (!directed && u != v) adj[v].push_back({u, w});
    }
    using P = std::pair<int, int>;
    std::priority_queue<P, std::vector<P>, std::greater<P>> pq;
    dist[source] = 0;
    pq.push({0, source});
    while (!pq.empty()) {
        P top = pq.top();
        pq.pop();
        int d = top.first, u = top.second;
        if (d > dist[u]) continue;
        for (const auto& nb : adj[u]) {
            int v = nb.first, w = nb.second;
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}
