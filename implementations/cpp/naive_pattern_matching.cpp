#include <stdexcept>
#include <string>
#include <vector>

namespace algolens { namespace strings {

namespace {
void validate_ascii_pair(const std::string& text, const std::string& pattern) {
    if (text.size() > 2147483647u || pattern.size() > 2147483647u) {
        throw std::invalid_argument("Input exceeds index range");
    }
    for (unsigned char c : text) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    for (unsigned char c : pattern) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
}
} // namespace

std::vector<int> naive_pattern_matching(const std::string& text, const std::string& pattern) {
    validate_ascii_pair(text, pattern);
    std::vector<int> matches;
    const int n = static_cast<int>(text.size());
    const int m = static_cast<int>(pattern.size());
    if (m == 0) {
        for (int i = 0; i <= n; ++i) matches.push_back(i);
        return matches;
    }
    if (m > n) return matches;
    for (int s = 0; s <= n - m; ++s) {
        int j = 0;
        while (j < m && text[s + j] == pattern[j]) {
            ++j;
        }
        if (j == m) matches.push_back(s);
    }
    return matches;
}

}} // namespace algolens::strings
