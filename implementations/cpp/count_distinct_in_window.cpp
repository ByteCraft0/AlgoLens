#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

std::vector<int> count_distinct_in_window(const std::vector<int>& values, int k) {
    if (values.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(values.size());
    if (k < 1 || k > length) throw std::invalid_argument("Invalid k");
    std::vector<int> output;
    std::unordered_map<int, int> counts;
    for (int right = 0; right < length; ++right) {
        ++counts[values[right]];
        if (right >= k) {
            if (--counts[values[right - k]] == 0) counts.erase(values[right - k]);
        }
        if (right >= k - 1) output.push_back(counts.size());
    }
    return output;
}

}} // namespace algolens::sliding_window
