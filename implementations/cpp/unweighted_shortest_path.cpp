#include <limits>
#include <queue>
#include <utility>
#include <vector>

std::vector<int> unweightedShortestPath(int n, const std::vector<std::pair<int, int>>& edges, bool directed, int source) {
    const int INF = std::numeric_limits<int>::max();
    std::vector<int> dist(n, INF);
    if (source < 0 || source >= n) return dist;
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) {
        adj[e.first].push_back(e.second);
        if (!directed && e.first != e.second) adj[e.second].push_back(e.first);
    }
    std::queue<int> q;
    dist[source] = 0;
    q.push(source);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (dist[v] == INF) {
                dist[v] = dist[u] + 1;
                q.push(v);
            }
        }
    }
    return dist;
}
