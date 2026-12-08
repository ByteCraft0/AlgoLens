#include <algorithm>
#include <vector>

static void permDfs(const std::vector<int>& sorted, std::vector<bool>& used,
                    std::vector<int>& cur, std::vector<std::vector<int>>& out) {
    if (cur.size() == sorted.size()) { out.push_back(cur); return; }
    for (std::size_t i = 0; i < sorted.size(); ++i) {
        if (used[i]) continue;
        if (i > 0 && sorted[i] == sorted[i - 1] && !used[i - 1]) continue;
        used[i] = true;
        cur.push_back(sorted[i]);
        permDfs(sorted, used, cur, out);
        cur.pop_back();
        used[i] = false;
    }
}

std::vector<std::vector<int>> uniquePermutations(std::vector<int> items) {
    std::sort(items.begin(), items.end());
    std::vector<std::vector<int>> out;
    std::vector<bool> used(items.size(), false);
    std::vector<int> cur;
    permDfs(items, used, cur, out);
    return out;
}
