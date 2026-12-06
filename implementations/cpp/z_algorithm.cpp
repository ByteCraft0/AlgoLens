#include <algorithm>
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

std::vector<int> z_algorithm(const std::string& text, const std::string& pattern) {
    validate_ascii_pair(text, pattern);
    std::vector<int> matches;
    const int n = static_cast<int>(text.size());
    const int m = static_cast<int>(pattern.size());
    if (m == 0) {
        for (int i = 0; i <= n; ++i) matches.push_back(i);
        return matches;
    }
    if (m > n) return matches;

    const int total = m + 1 + n;
    std::vector<int> combined;
    combined.reserve(static_cast<size_t>(total));
    for (unsigned char c : pattern) combined.push_back(c);
    combined.push_back(-1);
    for (unsigned char c : text) combined.push_back(c);

    std::vector<int> z(total, 0);
    int left = 0;
    int right = 0;
    for (int i = 1; i < total; ++i) {
        if (i <= right) {
            z[i] = std::min(right - i + 1, z[i - left]);
        }
        while (i + z[i] < total && combined[z[i]] == combined[i + z[i]]) {
            ++z[i];
        }
        if (i + z[i] - 1 > right) {
            left = i;
            right = i + z[i] - 1;
        }
    }

    for (int i = m + 1; i < total; ++i) {
        if (z[i] == m) {
            matches.push_back(i - m - 1);
        }
    }
    return matches;
}

}} // namespace algolens::strings
