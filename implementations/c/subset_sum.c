#include <stdlib.h>

int subset_sum(const int *items, int n, int target) {
    if (target < 0 || n < 0 || (n > 0 && !items)) return 0;
    int *dp = (int *)calloc((size_t)(target + 1), sizeof(int));
    if (!dp) return 0;
    dp[0] = 1;
    for (int i = 0; i < n; ++i) {
        if (items[i] < 0) { free(dp); return 0; }
        for (int s = target; s >= items[i]; --s) {
            if (dp[s - items[i]]) dp[s] = 1;
        }
    }
    int ans = dp[target];
    free(dp);
    return ans;
}
