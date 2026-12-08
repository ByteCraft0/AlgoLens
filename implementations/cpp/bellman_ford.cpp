#include <limits>
#include <tuple>
#include <vector>

bool bellmanFord(int n, const std::vector<std::tuple<int, int, int>>& edges, bool directed, int source, std::vector<int>& dist) {
    const int INF = std::numeric_limits<int>::max();
    dist.assign(n, INF);
    if (source < 0 || source >= n) return false;
    dist[source] = 0;
    for (int pass = 0; pass < n - 1; ++pass) {
        bool changed = false;
        for (const auto& edge : edges) {
            int u = std::get<0>(edge), v = std::get<1>(edge), w = std::get<2>(edge);
            if (dist[u] != INF && dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                changed = true;
            }
            if (!directed && dist[v] != INF && dist[v] + w < dist[u]) {
                dist[u] = dist[v] + w;
                changed = true;
            }
        }
        if (!changed) break;
    }
    for (const auto& edge : edges) {
        int u = std::get<0>(edge), v = std::get<1>(edge), w = std::get<2>(edge);
        if (dist[u] != INF && dist[u] + w < dist[v]) return true;
        if (!directed && dist[v] != INF && dist[v] + w < dist[u]) return true;
    }
    return false;
}
