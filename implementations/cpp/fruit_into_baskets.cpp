#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

struct FruitIntoBasketsResult {
    int start;
    int end;
    int length;
};

FruitIntoBasketsResult fruit_into_baskets(const std::vector<int>& values) {
    if (values.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(values.size());
    int left = 0, start = 0, best = 0;
    std::unordered_map<int, int> counts;
    for (int right = 0; right < length; ++right) {
        int entering = values[right];
        ++counts[entering];
        while (counts.size() > 2) {
            int leaving = values[left++];
            if (--counts[leaving] == 0) counts.erase(leaving);
        }
        int size = right - left + 1;
        if (size > best) {
            start = left;
            best = size;
        }
    }
    return FruitIntoBasketsResult{start, start + best, best};
}

}} // namespace algolens::sliding_window
