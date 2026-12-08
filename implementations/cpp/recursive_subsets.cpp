#include <vector>

static void subsetDfs(const std::vector<int>& arr, std::size_t idx, std::vector<int>& cur, std::vector<std::vector<int>>& out) {
    if (idx == arr.size()) {
        out.push_back(cur);
        return;
    }
    cur.push_back(arr[idx]);
    subsetDfs(arr, idx + 1, cur, out);
    cur.pop_back();
    subsetDfs(arr, idx + 1, cur, out);
}

std::vector<std::vector<int>> recursiveSubsets(const std::vector<int>& arr) {
    std::vector<std::vector<int>> out;
    std::vector<int> cur;
    subsetDfs(arr, 0, cur, out);
    return out;
}
