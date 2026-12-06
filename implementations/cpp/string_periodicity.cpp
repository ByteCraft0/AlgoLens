#include <stdexcept>
#include <string>
#include <vector>

namespace algolens { namespace strings {

struct StringPeriodicityResult {
    bool is_periodic;
    int period;
    int repetitions;
    std::string unit;
};

StringPeriodicityResult string_periodicity(const std::string& text) {
    if (text.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    for (unsigned char c : text) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    const int n = static_cast<int>(text.size());
    if (n == 0) return StringPeriodicityResult{false, 0, 0, ""};

    std::vector<int> lps(n, 0);
    int len = 0;
    for (int i = 1; i < n;) {
        if (text[i] == text[len]) {
            lps[i++] = ++len;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            lps[i++] = 0;
        }
    }

    int longest_border = lps[n - 1];
    int candidate = n - longest_border;
    if (longest_border > 0 && n % candidate == 0) {
        return StringPeriodicityResult{true, candidate, n / candidate, text.substr(0, static_cast<size_t>(candidate))};
    }
    return StringPeriodicityResult{false, n, 1, text};
}

}} // namespace algolens::strings
