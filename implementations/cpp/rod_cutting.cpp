#include <algorithm>
#include <vector>

int rodCutting(int length, const std::vector<int>& prices) {
    std::vector<int> dp(length + 1, 0);
    for (int len = 1; len <= length; ++len) {
        for (int cut = 1; cut <= len; ++cut) {
            dp[len] = std::max(dp[len], prices[cut - 1] + dp[len - cut]);
        }
    }
    return dp[length];
}
