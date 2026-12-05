#include <algorithm>
#include <deque>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace algolens { namespace sliding_window {

std::vector<int> find_all_anagrams(const std::string& source, const std::string& pattern) {
    if (source.size() > 2147483647u || pattern.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    const int length = static_cast<int>(source.size());
    for (char c : source) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    for (char c : pattern) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    std::vector<int> output;
    int width = static_cast<int>(pattern.size());
    if (width == 0) {
        for (int index = 0; index < length; ++index) output.push_back(index);
        output.push_back(length);
        return output;
    }
    int deficit[128] = {};
    for (char c : pattern) ++deficit[static_cast<unsigned char>(c)];
    int missing = width;
    int left = 0;
    for (int right = 0; right < length; ++right) {
        if (deficit[static_cast<unsigned char>(source[right])]-- > 0) --missing;
        if (right - left + 1 == width) {
            if (missing == 0) output.push_back(left);
            if (++deficit[static_cast<unsigned char>(source[left++])] > 0) ++missing;
        }
    }
    return output;
}

}} // namespace algolens::sliding_window
