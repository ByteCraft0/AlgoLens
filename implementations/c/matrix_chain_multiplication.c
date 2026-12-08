#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

int64_t matrix_chain_multiplication(const int *dims, int dims_len) {
    if (!dims || dims_len < 2) return -1;
    for (int i = 0; i < dims_len; ++i) if (dims[i] <= 0) return -1;
    int n = dims_len - 1;
    int64_t *dp = (int64_t *)calloc((size_t)(n * n), sizeof(int64_t));
    if (!dp) return -1;
    for (int len = 2; len <= n; ++len) {
        for (int i = 0; i <= n - len; ++i) {
            int j = i + len - 1;
            dp[i * n + j] = INT64_MAX;
            for (int k = i; k < j; ++k) {
                int64_t mult = (int64_t)dims[i] * dims[k + 1] * dims[j + 1];
                int64_t cost = dp[i * n + k] + dp[(k + 1) * n + j] + mult;
                if (cost < dp[i * n + j]) dp[i * n + j] = cost;
            }
        }
    }
    int64_t ans = dp[n - 1];
    free(dp);
    return ans;
}
