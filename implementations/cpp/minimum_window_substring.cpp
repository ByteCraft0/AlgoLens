#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

struct MinimumWindowSubstringResult {
    int start; // -1 indicates no solution
    int end;
    int length;
    std::string substring;
};

MinimumWindowSubstringResult minimum_window_substring(const std::string& source, const std::string& pattern) {
    if (source.size() > 2147483647u || pattern.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(source.size());
    for (char c : source) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    for (char c : pattern) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    int width = static_cast<int>(pattern.size());
    if (width == 0) {
        return MinimumWindowSubstringResult{0, 0, 0, ""};
    }
    int deficit[128] = {};
    for (char c : pattern) ++deficit[static_cast<unsigned char>(c)];
    int missing = width;
    int left = 0;
    int start = 0, best = 0;
    for (int right = 0; right < length; ++right) {
        if (deficit[static_cast<unsigned char>(source[right])]-- > 0) --missing;
        while (missing == 0) {
            int size = right - left + 1;
            if (best == 0 || size < best) {
                start = left;
                best = size;
            }
            if (++deficit[static_cast<unsigned char>(source[left++])] > 0) ++missing;
        }
    }
    if (!best) return {-1, -1, 0, ""};
    return MinimumWindowSubstringResult{start, start + best, best, source.substr(start, best)};
}

}} // namespace algolens::sliding_window
