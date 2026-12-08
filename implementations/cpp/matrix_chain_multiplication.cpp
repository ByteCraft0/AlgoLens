#include <algorithm>
#include <cstdint>
#include <limits>
#include <vector>

std::int64_t matrixChainMultiplication(const std::vector<int>& dims) {
    int n = static_cast<int>(dims.size()) - 1;
    std::vector<std::vector<std::int64_t>> dp(n, std::vector<std::int64_t>(n, 0));
    for (int len = 2; len <= n; ++len) {
        for (int i = 0; i <= n - len; ++i) {
            int j = i + len - 1;
            dp[i][j] = std::numeric_limits<std::int64_t>::max();
            for (int k = i; k < j; ++k) {
                std::int64_t cost = dp[i][k] + dp[k + 1][j] + static_cast<std::int64_t>(dims[i]) * dims[k + 1] * dims[j + 1];
                dp[i][j] = std::min(dp[i][j], cost);
            }
        }
    }
    return dp[0][n - 1];
}
