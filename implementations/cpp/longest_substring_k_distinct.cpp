#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

struct LongestSubstringKDistinctResult {
    int start; // -1 indicates no solution
    int end;
    int length;
    std::string substring;
};

LongestSubstringKDistinctResult longest_substring_k_distinct(const std::string& source, int k) {
    if (source.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(source.size());
    for (char c : source) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    if (k < 0) throw std::invalid_argument("Invalid k");
    int left = 0, start = 0, best = 0;
    std::unordered_map<int, int> counts;
    for (int right = 0; right < length; ++right) {
        int entering = source[right];
        ++counts[entering];
        while (counts.size() > static_cast<std::size_t>(k)) {
            int leaving = source[left++];
            if (--counts[leaving] == 0) counts.erase(leaving);
        }
        int size = right - left + 1;
        if (counts.size() == static_cast<std::size_t>(k) && size > best) {
            start = left;
            best = size;
        }
    }
    if (best == 0 && k > 0) return {-1, -1, 0, ""};
    return LongestSubstringKDistinctResult{start, start + best, best, source.substr(start, best)};
}

}} // namespace algolens::sliding_window
