#include <stdexcept>
#include <string>
#include <vector>

namespace algolens { namespace strings {

struct RleRun {
    char ch;
    int count;
};

std::vector<RleRun> run_length_encoding(const std::string& text) {
    if (text.size() > 2147483647u) throw std::invalid_argument("Input exceeds index range");
    for (unsigned char c : text) {
        if (c < 32 || c > 126) throw std::invalid_argument("Use printable ASCII characters");
    }
    std::vector<RleRun> runs;
    const int n = static_cast<int>(text.size());
    int i = 0;
    while (i < n) {
        char ch = text[i];
        int len = 1;
        while (i + len < n && text[i + len] == ch) {
            ++len;
        }
        runs.push_back(RleRun{ch, len});
        i += len;
    }
    return runs;
}

}} // namespace algolens::strings
