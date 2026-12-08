#include <algorithm>
#include <string>
#include <vector>

int longestCommonSubsequence(const std::string& a, const std::string& b) {
    std::size_t m = a.size(), n = b.size();
    std::vector<std::vector<int>> dp(m + 1, std::vector<int>(n + 1, 0));
    for (std::size_t i = 1; i <= m; ++i) {
        for (std::size_t j = 1; j <= n; ++j) {
            dp[i][j] = (a[i - 1] == b[j - 1]) ? 1 + dp[i - 1][j - 1] : std::max(dp[i - 1][j], dp[i][j - 1]);
        }
    }
    return dp[m][n];
}
