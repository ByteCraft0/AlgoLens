#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

struct LongestRepeatingCharacterReplacementResult {
    int start;
    int end;
    int length;
    std::string substring;
};

static int maxCount(const std::unordered_map<int, int>& counts) {
    int maximum = 0;
    for (const auto& entry : counts) maximum = std::max(maximum, entry.second);
    return maximum;
}

LongestRepeatingCharacterReplacementResult longest_repeating_character_replacement(const std::string& source, int k) {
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
        while (right - left + 1 - maxCount(counts) > k) {
            int leaving = source[left++];
            if (--counts[leaving] == 0) counts.erase(leaving);
        }
        int size = right - left + 1;
        if (size > best) {
            start = left;
            best = size;
        }
    }
    return LongestRepeatingCharacterReplacementResult{start, start + best, best, source.substr(start, best)};
}

}} // namespace algolens::sliding_window
