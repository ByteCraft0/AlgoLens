#include <algorithm>
#include <tuple>
#include <vector>

static int findRoot(std::vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

int kruskalMstWeight(int n, std::vector<std::tuple<int, int, int>> edges) {
    std::sort(edges.begin(), edges.end(), [](const auto& a, const auto& b) {
        return std::get<2>(a) < std::get<2>(b);
    });
    std::vector<int> parent(n);
    for (int i = 0; i < n; ++i) parent[i] = i;
    int total = 0;
    for (const auto& edge : edges) {
        int u = std::get<0>(edge), v = std::get<1>(edge), w = std::get<2>(edge);
        int ru = findRoot(parent, u);
        int rv = findRoot(parent, v);
        if (ru != rv) {
            parent[rv] = ru;
            total += w;
        }
    }
    return total;
}
