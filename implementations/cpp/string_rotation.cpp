#include <stdexcept>
#include <string>
#include <vector>

namespace algolens { namespace strings {

namespace {
void validate_ascii_pair(const std::string& first, const std::string& second) {
    if (first.size() > 2147483647u || second.size() > 2147483647u) {
        throw std::invalid_argument("Input exceeds index range");
    }
    for (unsigned char c : first) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    for (unsigned char c : second) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
}
} // namespace

bool string_rotation(const std::string& first, const std::string& second) {
    validate_ascii_pair(first, second);
    if (first.size() != second.size()) return false;
    const size_t n = first.size();
    if (n == 0) return true;

    std::vector<size_t> lps(n, 0);
    size_t len = 0;
    for (size_t i = 1; i < n;) {
        if (second[i] == second[len]) {
            lps[i++] = ++len;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            lps[i++] = 0;
        }
    }

    size_t i = 0;
    size_t j = 0;
    const size_t total = 2 * n;
    while (i < total) {
        if (first[i % n] == second[j]) {
            ++i;
            ++j;
            if (j == n) return true;
        } else if (j > 0) {
            j = lps[j - 1];
        } else {
            ++i;
        }
    }
    return false;
}

}} // namespace algolens::strings
