#include <algorithm>
#include <stdexcept>
#include <string>
#include <vector>

namespace algolens { namespace strings {

struct ManachersAlgorithmResult {
    int start;
    int end;
    int length;
    std::string substring;
};

ManachersAlgorithmResult manachers_algorithm(const std::string& text) {
    if (text.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    for (unsigned char c : text) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    const int n = static_cast<int>(text.size());
    if (n == 0) return ManachersAlgorithmResult{0, 0, 0, ""};

    const int t_len = 2 * n + 1;
    std::vector<int> t(t_len, -1);
    for (int i = 0; i < n; ++i) {
        t[2 * i + 1] = static_cast<unsigned char>(text[i]);
    }
    std::vector<int> radius(t_len, 0);

    int center = 0;
    int right = 0;
    int best_len = 0;
    int best_start = 0;

    for (int i = 0; i < t_len; ++i) {
        if (i < right) {
            radius[i] = std::min(right - i, radius[2 * center - i]);
        }
        while (i - radius[i] - 1 >= 0 && i + radius[i] + 1 < t_len &&
               t[i - radius[i] - 1] == t[i + radius[i] + 1]) {
            ++radius[i];
        }
        if (i + radius[i] > right) {
            center = i;
            right = i + radius[i];
        }
        if (radius[i] > best_len) {
            best_len = radius[i];
            best_start = (i - radius[i]) / 2;
        }
    }

    return ManachersAlgorithmResult{
        best_start,
        best_start + best_len,
        best_len,
        text.substr(static_cast<size_t>(best_start), static_cast<size_t>(best_len)),
    };
}

}} // namespace algolens::strings
