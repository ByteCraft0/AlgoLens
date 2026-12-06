#include <algorithm>
#include <stdexcept>
#include <string>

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

bool isomorphic_strings(const std::string& first, const std::string& second) {
    validate_ascii_pair(first, second);
    if (first.size() != second.size()) return false;
    int forward[128];
    int reverse[128];
    std::fill(std::begin(forward), std::end(forward), -1);
    std::fill(std::begin(reverse), std::end(reverse), -1);

    for (size_t i = 0; i < first.size(); ++i) {
        int a = static_cast<unsigned char>(first[i]);
        int b = static_cast<unsigned char>(second[i]);
        if (forward[a] == -1 && reverse[b] == -1) {
            forward[a] = b;
            reverse[b] = a;
        } else if (forward[a] != b || reverse[b] != a) {
            return false;
        }
    }
    return true;
}

}} // namespace algolens::strings
