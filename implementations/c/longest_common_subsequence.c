#include <stdlib.h>
#include <string.h>

int longest_common_subsequence(const char *a, const char *b) {
    if (!a || !b) return -1;
    size_t m = strlen(a), n = strlen(b);
    int *dp = (int *)calloc((m + 1) * (n + 1), sizeof(int));
    if (!dp) return -1;
    for (size_t i = 1; i <= m; ++i) {
        for (size_t j = 1; j <= n; ++j) {
            if (a[i - 1] == b[j - 1]) {
                dp[i * (n + 1) + j] = 1 + dp[(i - 1) * (n + 1) + (j - 1)];
            } else {
                int up = dp[(i - 1) * (n + 1) + j];
                int left = dp[i * (n + 1) + (j - 1)];
                dp[i * (n + 1) + j] = up > left ? up : left;
            }
        }
    }
    int ans = dp[m * (n + 1) + n];
    free(dp);
    return ans;
}
