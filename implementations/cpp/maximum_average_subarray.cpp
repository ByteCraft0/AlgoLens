#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

struct MaximumAverageSubarrayResult {
    int start;
    int end;
    double average;
};

MaximumAverageSubarrayResult maximum_average_subarray(const std::vector<int>& values, int k) {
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
    return MaximumAverageSubarrayResult{start, start + k, (double) best / k};
}

}} // namespace algolens::sliding_window
