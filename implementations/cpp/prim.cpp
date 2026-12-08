#include <functional>
#include <queue>
#include <tuple>
#include <utility>
#include <vector>

int primMstWeight(int n, const std::vector<std::tuple<int, int, int>>& edges, int source) {
    if (n <= 0 || source < 0 || source >= n) return 0;
    std::vector<std::vector<std::pair<int, int>>> adj(n);
    for (const auto& edge : edges) {
        int u = std::get<0>(edge), v = std::get<1>(edge), w = std::get<2>(edge);
        adj[u].push_back({v, w});
        if (u != v) adj[v].push_back({u, w});
    }
    std::vector<bool> inMst(n, false);
    using P = std::pair<int, int>;
    std::priority_queue<P, std::vector<P>, std::greater<P>> pq;
    pq.push({0, source});
    int total = 0;
    while (!pq.empty()) {
        P top = pq.top();
        pq.pop();
        int w = top.first, u = top.second;
        if (inMst[u]) continue;
        inMst[u] = true;
        total += w;
        for (const auto& nb : adj[u]) {
            if (!inMst[nb.first]) pq.push({nb.second, nb.first});
        }
    }
    return total;
}
