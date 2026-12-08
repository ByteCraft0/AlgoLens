#include <stdint.h>
#include <stdlib.h>

int64_t fibonacci_dp(int n) {
    if (n < 0 || n > 92) return -1;
    if (n <= 1) return n;
    int64_t *dp = (int64_t *)malloc((size_t)(n + 1) * sizeof(int64_t));
    if (!dp) return -1;
    dp[0] = 0;
    dp[1] = 1;
    for (int i = 2; i <= n; ++i) dp[i] = dp[i - 1] + dp[i - 2];
    int64_t ans = dp[n];
    free(dp);
    return ans;
}
