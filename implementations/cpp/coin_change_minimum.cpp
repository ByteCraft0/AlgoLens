#include <algorithm>
#include <limits>
#include <vector>

int coinChangeMinimum(const std::vector<int>& coins, int amount) {
    const int INF = std::numeric_limits<int>::max();
    std::vector<int> dp(amount + 1, INF);
    dp[0] = 0;
    for (int a = 1; a <= amount; ++a) {
        for (int c : coins) {
            if (c <= a && dp[a - c] != INF) dp[a] = std::min(dp[a], dp[a - c] + 1);
        }
    }
    return dp[amount] == INF ? -1 : dp[amount];
}
