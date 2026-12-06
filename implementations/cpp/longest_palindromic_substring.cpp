#include <stdexcept>
#include <string>

namespace algolens { namespace strings {

struct LongestPalindromicSubstringResult {
    int start;
    int end;
    int length;
    std::string substring;
};

LongestPalindromicSubstringResult longest_palindromic_substring(const std::string& text) {
    if (text.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    for (unsigned char c : text) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    const int n = static_cast<int>(text.size());
    if (n == 0) return LongestPalindromicSubstringResult{0, 0, 0, ""};

    int best_start = 0;
    int best_len = 1;
    auto expand = [&](int left, int right) {
        while (left >= 0 && right < n && text[left] == text[right]) {
            int len = right - left + 1;
            if (len > best_len) {
                best_len = len;
                best_start = left;
            }
            --left;
            ++right;
        }
    };

    for (int center = 0; center < n; ++center) {
        expand(center, center);
        expand(center, center + 1);
    }

    return LongestPalindromicSubstringResult{
        best_start,
        best_start + best_len,
        best_len,
        text.substr(static_cast<size_t>(best_start), static_cast<size_t>(best_len)),
    };
}

}} // namespace algolens::strings
