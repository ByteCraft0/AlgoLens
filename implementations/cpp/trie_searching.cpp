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

bool valid_word(const std::string& w) {
    if (w.empty()) return false;
    for (char c : w) if (c < 'a' || c > 'z') return false;
    return true;
}
} // namespace

ThResult trie_searching(const std::vector<std::string>& words, const std::string& query) {
    if (!valid_word(query)) throw std::invalid_argument("Trie supports lowercase [a-z] only.");
    ThResult res;
    auto root = std::make_unique<TrieNode>();
    for (const auto& w : words) {
        if (!valid_word(w)) throw std::invalid_argument("Trie supports lowercase [a-z] only.");
        TrieNode* curr = root.get();
        for (char ch : w) {
            std::size_t idx = static_cast<std::size_t>(ch - 'a');
            if (!curr->children[idx]) curr->children[idx] = std::make_unique<TrieNode>();
            curr = curr->children[idx].get();
        }
        curr->is_terminal = true;
    }
    const TrieNode* curr = root.get();
    for (char ch : query) {
        curr = curr->children[static_cast<std::size_t>(ch - 'a')].get();
        if (!curr) break;
    }
    res.found = (curr != nullptr && curr->is_terminal);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
