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

std::vector<int> boyer_moore(const std::string& text, const std::string& pattern) {
    validate_ascii_pair(text, pattern);
    std::vector<int> matches;
    const int n = static_cast<int>(text.size());
    const int m = static_cast<int>(pattern.size());
    if (m == 0) {
        for (int i = 0; i <= n; ++i) matches.push_back(i);
        return matches;
    }
    if (m > n) return matches;

    int bad_char[128];
    std::fill(std::begin(bad_char), std::end(bad_char), -1);
    for (int i = 0; i < m; ++i) {
        bad_char[static_cast<unsigned char>(pattern[i])] = i;
    }

    std::vector<int> bpos(m + 1, 0);
    std::vector<int> shift(m + 1, 0);
    int i = m;
    int j = m + 1;
    bpos[i] = j;
    while (i > 0) {
        while (j <= m && pattern[i - 1] != pattern[j - 1]) {
            if (shift[j] == 0) shift[j] = j - i;
            j = bpos[j];
        }
        --i;
        --j;
        bpos[i] = j;
    }

    j = bpos[0];
    for (i = 0; i <= m; ++i) {
        if (shift[i] == 0) shift[i] = j;
        if (i == j) j = bpos[j];
    }

    int s = 0;
    while (s <= n - m) {
        int k = m - 1;
        while (k >= 0 && pattern[k] == text[s + k]) {
            --k;
        }
        if (k < 0) {
            matches.push_back(s);
            s += shift[0];
        } else {
            int bc_shift = k - bad_char[static_cast<unsigned char>(text[s + k])];
            int gs_shift = shift[k + 1];
            s += std::max(bc_shift, gs_shift);
        }
    }
    return matches;
}

}} // namespace algolens::strings
