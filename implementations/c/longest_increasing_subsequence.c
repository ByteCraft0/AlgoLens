#include <stdlib.h>

int longest_increasing_subsequence(const int *nums, int n) {
    if (n < 0 || (n > 0 && !nums)) return -1;
    if (n == 0) return 0;
    int *dp = (int *)malloc((size_t)n * sizeof(int));
    if (!dp) return -1;
    int best = 1;
    for (int i = 0; i < n; ++i) {
        dp[i] = 1;
        for (int j = 0; j < i; ++j) {
            if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;
        }
        if (dp[i] > best) best = dp[i];
    }
    free(dp);
    return best;
}
