#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

struct MaximumConsecutiveOnesIiiResult {
    int start;
    int end;
    int length;
};

MaximumConsecutiveOnesIiiResult maximum_consecutive_ones_iii(const std::vector<int>& values, int k) {
    if (values.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(values.size());
    if (k < 0) throw std::invalid_argument("Invalid k");
    for (int value : values) {
        if (value != 0 && value != 1) throw std::invalid_argument("Invalid array element");
    }
    int left = 0, start = 0, best = 0;
    long long total = 0;
    for (int right = 0; right < length; ++right) {
        if (values[right] == 0) ++total;
        while (total > k) {
            if (values[left++] == 0) --total;
        }
        int size = right - left + 1;
        if (size > best) {
            start = left;
            best = size;
        }
    }
    return MaximumConsecutiveOnesIiiResult{start, start + best, best};
}

}} // namespace algolens::sliding_window
