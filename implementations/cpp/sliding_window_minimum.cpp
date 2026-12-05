#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

std::vector<int> sliding_window_minimum(const std::vector<int>& values, int k) {
    if (values.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(values.size());
    if (k < 1 || k > length) throw std::invalid_argument("Invalid k");
    std::vector<int> output;
    std::deque<int> queue;
    for (int right = 0; right < length; ++right) {
        if (!queue.empty() && queue.front() <= right - k) queue.pop_front();
        while (!queue.empty() && values[queue.back()] > values[right]) {
            queue.pop_back();
        }
        queue.push_back(right);
        if (right >= k - 1) output.push_back(values[queue.front()]);
    }
    return output;
}

}} // namespace algolens::sliding_window
