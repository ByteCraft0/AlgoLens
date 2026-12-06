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

std::vector<int> rabin_karp(const std::string& text, const std::string& pattern) {
    validate_ascii_pair(text, pattern);
    std::vector<int> matches;
    const int n = static_cast<int>(text.size());
    const int m = static_cast<int>(pattern.size());
    if (m == 0) {
        for (int i = 0; i <= n; ++i) matches.push_back(i);
        return matches;
    }
    if (m > n) return matches;

    constexpr int base = 256;
    constexpr int mod = 101;
    int high_pow = 1;
    for (int i = 0; i + 1 < m; ++i) {
        high_pow = (high_pow * base) % mod;
    }

    int pattern_hash = 0;
    int window_hash = 0;
    for (int i = 0; i < m; ++i) {
        pattern_hash = (pattern_hash * base + static_cast<unsigned char>(pattern[i])) % mod;
        window_hash = (window_hash * base + static_cast<unsigned char>(text[i])) % mod;
    }

    for (int s = 0; s <= n - m; ++s) {
        if (window_hash == pattern_hash) {
            int j = 0;
            while (j < m && text[s + j] == pattern[j]) {
                ++j;
            }
            if (j == m) matches.push_back(s);
        }
        if (s < n - m) {
            int outgoing = (static_cast<unsigned char>(text[s]) * high_pow) % mod;
            window_hash = (window_hash - outgoing + mod) % mod;
            window_hash = (window_hash * base + static_cast<unsigned char>(text[s + m])) % mod;
        }
    }
    return matches;
}

}} // namespace algolens::strings
