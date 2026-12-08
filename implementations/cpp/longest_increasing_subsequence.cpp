#include <algorithm>
#include <vector>

int longestIncreasingSubsequence(const std::vector<int>& nums) {
    if (nums.empty()) return 0;
    std::vector<int> dp(nums.size(), 1);
    int best = 1;
    for (std::size_t i = 0; i < nums.size(); ++i) {
        for (std::size_t j = 0; j < i; ++j) {
            if (nums[j] < nums[i]) dp[i] = std::max(dp[i], dp[j] + 1);
        }
        best = std::max(best, dp[i]);
    }
    return best;
}
