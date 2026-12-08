#include <utility>
#include <vector>

static void dfs1(int u, const std::vector<std::vector<int>>& adj, std::vector<bool>& vis, std::vector<int>& stack) {
    vis[u] = true;
    for (int v : adj[u]) if (!vis[v]) dfs1(v, adj, vis, stack);
    stack.push_back(u);
}

static void dfs2(int u, int compId, const std::vector<std::vector<int>>& rev, std::vector<int>& comp) {
    comp[u] = compId;
    for (int v : rev[u]) if (comp[v] == -1) dfs2(v, compId, rev, comp);
}

int kosarajuScc(int n, const std::vector<std::pair<int, int>>& edges, std::vector<int>& outComp) {
    std::vector<std::vector<int>> adj(n), rev(n);
    for (const auto& e : edges) {
        adj[e.first].push_back(e.second);
        rev[e.second].push_back(e.first);
    }
    std::vector<bool> vis(n, false);
    std::vector<int> stack;
    for (int i = 0; i < n; ++i) if (!vis[i]) dfs1(i, adj, vis, stack);
    outComp.assign(n, -1);
    int count = 0;
    while (!stack.empty()) {
        int u = stack.back();
        stack.pop_back();
        if (outComp[u] == -1) dfs2(u, count++, rev, outComp);
    }
    return count;
}
