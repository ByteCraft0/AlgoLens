#include <stdint.h>
#include <stdlib.h>

int64_t coin_change_count_ways(const int *coins, int k, int amount) {
    if (amount < 0 || k < 0 || (k > 0 && !coins)) return -1;
    for (int i = 0; i < k; ++i) if (coins[i] <= 0) return -1;
    int64_t *dp = (int64_t *)calloc((size_t)(amount + 1), sizeof(int64_t));
    if (!dp) return -1;
    dp[0] = 1;
    for (int i = 0; i < k; ++i) {
        for (int a = coins[i]; a <= amount; ++a) {
            dp[a] += dp[a - coins[i]];
        }
    }
    int64_t ans = dp[amount];
    free(dp);
    return ans;
}
