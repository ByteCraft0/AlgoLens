#include <cstdint>
#include <vector>

std::int64_t coinChangeCountWays(const std::vector<int>& coins, int amount) {
    std::vector<std::int64_t> dp(amount + 1, 0);
    dp[0] = 1;
    for (int c : coins) {
        for (int a = c; a <= amount; ++a) dp[a] += dp[a - c];
    }
    return dp[amount];
}
