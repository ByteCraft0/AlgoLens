#include <algorithm>
#include <utility>
#include <vector>

static bool topoDfs(int u, const std::vector<std::vector<int>>& adj, std::vector<int>& state, std::vector<int>& post) {
    state[u] = 1;
    for (int v : adj[u]) {
        if (state[v] == 1) return false;
        if (state[v] == 0 && !topoDfs(v, adj, state, post)) return false;
    }
    state[u] = 2;
    post.push_back(u);
    return true;
}

std::vector<int> topologicalSortDfs(int n, const std::vector<std::pair<int, int>>& edges) {
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) adj[e.first].push_back(e.second);
    std::vector<int> state(n, 0), post;
    for (int i = 0; i < n; ++i) {
        if (state[i] == 0 && !topoDfs(i, adj, state, post)) return {};
    }
    std::reverse(post.begin(), post.end());
    return post;
}
