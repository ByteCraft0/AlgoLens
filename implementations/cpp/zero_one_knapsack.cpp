#include <algorithm>
#include <vector>

int zeroOneKnapsack(int capacity, const std::vector<int>& weights, const std::vector<int>& values) {
    if (capacity <= 0 || weights.empty()) return 0;
    std::vector<int> dp(capacity + 1, 0);
    for (std::size_t i = 0; i < weights.size(); ++i) {
        for (int w = capacity; w >= weights[i]; --w) {
            dp[w] = std::max(dp[w], dp[w - weights[i]] + values[i]);
        }
    }
    return dp[capacity];
}
