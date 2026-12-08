#include <stdlib.h>

int rod_cutting(int length, const int *prices, int prices_len) {
    if (length < 0 || prices_len < length || (length > 0 && !prices)) return -1;
    for (int i = 0; i < prices_len; ++i) if (prices[i] < 0) return -1;
    int *dp = (int *)calloc((size_t)(length + 1), sizeof(int));
    if (!dp) return -1;
    for (int len = 1; len <= length; ++len) {
        int best = 0;
        for (int cut = 1; cut <= len; ++cut) {
            int cand = prices[cut - 1] + dp[len - cut];
            if (cand > best) best = cand;
        }
        dp[len] = best;
    }
    int ans = dp[length];
    free(dp);
    return ans;
}
