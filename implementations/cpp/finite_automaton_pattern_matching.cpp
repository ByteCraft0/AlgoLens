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

std::vector<int> finite_automaton_pattern_matching(const std::string& text, const std::string& pattern) {
    validate_ascii_pair(text, pattern);
    std::vector<int> matches;
    const int n = static_cast<int>(text.size());
    const int m = static_cast<int>(pattern.size());
    if (m == 0) {
        for (int i = 0; i <= n; ++i) matches.push_back(i);
        return matches;
    }
    if (m > n) return matches;

    constexpr int alphabet = 128;
    std::vector<int> delta(static_cast<size_t>(m + 1) * alphabet, 0);
    delta[static_cast<unsigned char>(pattern[0])] = 1;
    int lps = 0;
    for (int state = 1; state <= m; ++state) {
        for (int c = 0; c < alphabet; ++c) {
            delta[static_cast<size_t>(state) * alphabet + c] =
                delta[static_cast<size_t>(lps) * alphabet + c];
        }
        if (state < m) {
            unsigned char next_ch = static_cast<unsigned char>(pattern[state]);
            delta[static_cast<size_t>(state) * alphabet + next_ch] = state + 1;
            lps = delta[static_cast<size_t>(lps) * alphabet + next_ch];
        }
    }

    int state = 0;
    for (int i = 0; i < n; ++i) {
        state = delta[static_cast<size_t>(state) * alphabet + static_cast<unsigned char>(text[i])];
        if (state == m) {
            matches.push_back(i + 1 - m);
        }
    }
    return matches;
}

}} // namespace algolens::strings
