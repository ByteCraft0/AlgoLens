#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

struct MaximumSumSubarrayKResult {
    int start;
    int end;
    long long sum;
};

MaximumSumSubarrayKResult maximum_sum_subarray_k(const std::vector<int>& values, int k) {
    if (values.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(values.size());
    if (k < 1 || k > length) throw std::invalid_argument("Invalid k");
    long long total = 0;
    for (int index = 0; index < k; ++index) total += values[index];
    long long best = total;
    int start = 0;
    for (int right = k; right < length; ++right) {
        total += (long long) values[right] - values[right - k];
        if (total > best) {
            best = total;
            start = right - k + 1;
        }
    }
    return MaximumSumSubarrayKResult{start, start + k, best};
}

}} // namespace algolens::sliding_window
