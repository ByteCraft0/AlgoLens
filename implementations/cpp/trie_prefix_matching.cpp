#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <array>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
struct TrieNode {
    std::array<std::unique_ptr<TrieNode>, 26> children;
    bool is_terminal = false;
};

bool valid_word(const std::string& w, bool allow_empty = false) {
    if (w.empty()) return allow_empty;
    for (char c : w) if (c < 'a' || c > 'z') return false;
    return true;
}

void collect(const TrieNode* node, std::string& path, std::vector<std::string>& out) {
    if (!node) return;
    if (node->is_terminal) out.push_back(path);
    for (int i = 0; i < 26; ++i) {
        if (node->children[i]) {
            path.push_back(static_cast<char>('a' + i));
            collect(node->children[i].get(), path, out);
            path.pop_back();
        }
    }
}
} // namespace

ThResult trie_prefix_matching(const std::vector<std::string>& words, const std::string& prefix) {
    if (!valid_word(prefix, true)) throw std::invalid_argument("Trie supports lowercase [a-z] only.");
    ThResult res;
    auto root = std::make_unique<TrieNode>();
    for (const auto& w : words) {
        if (!valid_word(w, false)) throw std::invalid_argument("Trie supports lowercase [a-z] only.");
        TrieNode* curr = root.get();
        for (char ch : w) {
            std::size_t idx = static_cast<std::size_t>(ch - 'a');
            if (!curr->children[idx]) curr->children[idx] = std::make_unique<TrieNode>();
            curr = curr->children[idx].get();
        }
        curr->is_terminal = true;
    }

    const TrieNode* curr = root.get();
    for (char ch : prefix) {
        curr = curr->children[static_cast<std::size_t>(ch - 'a')].get();
        if (!curr) break;
    }
    if (curr) {
        std::string path = prefix;
        collect(curr, path, res.words);
        res.found = !res.words.empty();
    }
    return res;
}

} // namespace trees_hashing
} // namespace algolens
