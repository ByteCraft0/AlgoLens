#include <stdlib.h>
#include <string.h>

int edit_distance(const char *a, const char *b) {
    if (!a || !b) return -1;
    size_t m = strlen(a), n = strlen(b);
    int *dp = (int *)malloc((m + 1) * (n + 1) * sizeof(int));
    if (!dp) return -1;
    for (size_t i = 0; i <= m; ++i) dp[i * (n + 1)] = (int)i;
    for (size_t j = 0; j <= n; ++j) dp[j] = (int)j;
    for (size_t i = 1; i <= m; ++i) {
        for (size_t j = 1; j <= n; ++j) {
            if (a[i - 1] == b[j - 1]) {
                dp[i * (n + 1) + j] = dp[(i - 1) * (n + 1) + (j - 1)];
            } else {
                int del = dp[(i - 1) * (n + 1) + j];
                int ins = dp[i * (n + 1) + (j - 1)];
                int rep = dp[(i - 1) * (n + 1) + (j - 1)];
                int mn = del < ins ? del : ins;
                if (rep < mn) mn = rep;
                dp[i * (n + 1) + j] = 1 + mn;
            }
        }
    }
    int ans = dp[m * (n + 1) + n];
    free(dp);
    return ans;
}
