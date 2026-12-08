#include <stdlib.h>

int zero_one_knapsack(int capacity, const int *weights, const int *values, int n) {
    if (capacity < 0 || n < 0 || (n > 0 && (!weights || !values))) return -1;
    if (n == 0 || capacity == 0) return 0;
    int *dp = (int *)calloc((size_t)(capacity + 1), sizeof(int));
    if (!dp) return -1;
    for (int i = 0; i < n; ++i) {
        if (weights[i] <= 0 || values[i] < 0) { free(dp); return -1; }
        for (int w = capacity; w >= weights[i]; --w) {
            int cand = dp[w - weights[i]] + values[i];
            if (cand > dp[w]) dp[w] = cand;
        }
    }
    int ans = dp[capacity];
    free(dp);
    return ans;
}
