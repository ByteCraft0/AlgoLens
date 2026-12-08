#include <limits.h>
#include <stdlib.h>

int coin_change_minimum(const int *coins, int k, int amount) {
    if (amount < 0 || k < 0 || (k > 0 && !coins)) return -1;
    for (int i = 0; i < k; ++i) if (coins[i] <= 0) return -1;
    int *dp = (int *)malloc((size_t)(amount + 1) * sizeof(int));
    if (!dp) return -1;
    for (int a = 0; a <= amount; ++a) dp[a] = INT_MAX;
    dp[0] = 0;
    for (int a = 1; a <= amount; ++a) {
        for (int i = 0; i < k; ++i) {
            if (coins[i] <= a && dp[a - coins[i]] != INT_MAX && dp[a - coins[i]] + 1 < dp[a]) {
                dp[a] = dp[a - coins[i]] + 1;
            }
        }
    }
    int ans = (dp[amount] == INT_MAX) ? -1 : dp[amount];
    free(dp);
    return ans;
}
