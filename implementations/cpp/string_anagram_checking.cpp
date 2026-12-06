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

bool string_anagram_checking(const std::string& first, const std::string& second) {
    validate_ascii_pair(first, second);
    if (first.size() != second.size()) return false;
    int counts[128] = {};
    for (size_t i = 0; i < first.size(); ++i) {
        ++counts[static_cast<unsigned char>(first[i])];
        --counts[static_cast<unsigned char>(second[i])];
    }
    for (int c = 32; c <= 126; ++c) {
        if (counts[c] != 0) return false;
    }
    return true;
}

}} // namespace algolens::strings
