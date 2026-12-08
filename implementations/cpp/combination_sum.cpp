#include <algorithm>
#include <vector>

static void csDfs(const std::vector<int>& cands, std::size_t idx, int rem,
                  std::vector<int>& cur, std::vector<std::vector<int>>& out) {
    if (rem == 0) { out.push_back(cur); return; }
    for (std::size_t i = idx; i < cands.size(); ++i) {
        if (cands[i] > rem) break;
        cur.push_back(cands[i]);
        csDfs(cands, i, rem - cands[i], cur, out);
        cur.pop_back();
    }
}

std::vector<std::vector<int>> combinationSum(std::vector<int> candidates, int target) {
    if (target < 0) return {};
    std::sort(candidates.begin(), candidates.end());
    candidates.erase(std::unique(candidates.begin(), candidates.end()), candidates.end());
    for (int c : candidates) if (c <= 0) return {};
    std::vector<std::vector<int>> out;
    std::vector<int> cur;
    csDfs(candidates, 0, target, cur, out);
    return out;
}
