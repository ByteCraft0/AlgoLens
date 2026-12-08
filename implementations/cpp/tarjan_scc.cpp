#include <algorithm>
#include <utility>
#include <vector>

static void tarjanDfs(int u, const std::vector<std::vector<int>>& adj, int& timer, int& sccCount,
                      std::vector<int>& disc, std::vector<int>& low, std::vector<bool>& onStack,
                      std::vector<int>& st, std::vector<int>& comp) {
    disc[u] = low[u] = ++timer;
    st.push_back(u);
    onStack[u] = true;
    for (int v : adj[u]) {
        if (!disc[v]) {
            tarjanDfs(v, adj, timer, sccCount, disc, low, onStack, st, comp);
            low[u] = std::min(low[u], low[v]);
        } else if (onStack[v]) {
            low[u] = std::min(low[u], disc[v]);
        }
    }
    if (low[u] == disc[u]) {
        while (!st.empty()) {
            int w = st.back();
            st.pop_back();
            onStack[w] = false;
            comp[w] = sccCount;
            if (w == u) break;
        }
        sccCount++;
    }
}

int tarjanScc(int n, const std::vector<std::pair<int, int>>& edges, std::vector<int>& outComp) {
    std::vector<std::vector<int>> adj(n);
    for (const auto& e : edges) adj[e.first].push_back(e.second);
    std::vector<int> disc(n, 0), low(n, 0), st;
    std::vector<bool> onStack(n, false);
    outComp.assign(n, -1);
    int timer = 0, sccCount = 0;
    for (int i = 0; i < n; ++i) {
        if (!disc[i]) tarjanDfs(i, adj, timer, sccCount, disc, low, onStack, st, outComp);
    }
    return sccCount;
}
