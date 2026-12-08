#include <vector>

bool subsetSum(const std::vector<int>& items, int target) {
    if (target < 0) return false;
    std::vector<bool> dp(target + 1, false);
    dp[0] = true;
    for (int v : items) {
        for (int s = target; s >= v; --s) {
            if (dp[s - v]) dp[s] = true;
        }
    }
    return dp[target];
}
