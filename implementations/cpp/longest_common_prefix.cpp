#include <algorithm>
#include <stdexcept>
#include <string>
#include <vector>

namespace algolens { namespace strings {

std::string longest_common_prefix(const std::vector<std::string>& strings) {
    if (strings.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    for (const auto& s : strings) {
        if (s.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
        for (unsigned char c : s) {
            if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
        }
    }
    if (strings.empty()) return "";

    size_t prefix_len = strings[0].size();
    for (size_t i = 1; i < strings.size() && prefix_len > 0; ++i) {
        size_t limit = std::min(prefix_len, strings[i].size());
        size_t j = 0;
        while (j < limit && strings[0][j] == strings[i][j]) {
            ++j;
        }
        prefix_len = j;
    }
    return strings[0].substr(0, prefix_len);
}

}} // namespace algolens::strings
