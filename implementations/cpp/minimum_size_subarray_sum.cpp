#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

struct MinimumSizeSubarraySumResult {
    int start; // -1 indicates no solution
    int end;
    int length;
};

MinimumSizeSubarraySumResult minimum_size_subarray_sum(const std::vector<int>& values, int target) {
    if (values.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(values.size());
    if (target < 1) throw std::invalid_argument("Invalid target");
    for (int value : values) {
        if (value <= 0) throw std::invalid_argument("Invalid array element");
    }
    int left = 0, start = 0, best = 0;
    long long total = 0;
    for (int right = 0; right < length; ++right) {
        total += values[right];
        while (total >= target) {
            int size = right - left + 1;
            if (best == 0 || size < best) {
                best = size;
                start = left;
            }
            total -= values[left++];
        }
    }
    if (best == 0) return {-1, -1, 0};
    return MinimumSizeSubarraySumResult{start, start + best, best};
}

}} // namespace algolens::sliding_window
