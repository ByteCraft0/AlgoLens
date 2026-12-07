#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <cstdint>
#include <limits>
#include <memory>
#include <queue>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
struct BtNode {
    int key;
    std::unique_ptr<BtNode> left;
    std::unique_ptr<BtNode> right;
    explicit BtNode(int k) : key(k) {}
};

std::unique_ptr<BtNode> build_bt(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null) {
    if (tokens.empty() || (!is_null.empty() && is_null[0])) return nullptr;
    auto root = std::make_unique<BtNode>(tokens[0]);
    std::queue<BtNode*> q;
    q.push(root.get());
    std::size_t idx = 1;
    while (!q.empty() && idx < tokens.size()) {
        BtNode* p = q.front();
        q.pop();
        if (idx < tokens.size()) {
            if (is_null.empty() || !is_null[idx]) {
                p->left = std::make_unique<BtNode>(tokens[idx]);
                q.push(p->left.get());
            }
            ++idx;
        }
        if (idx < tokens.size()) {
            if (is_null.empty() || !is_null[idx]) {
                p->right = std::make_unique<BtNode>(tokens[idx]);
                q.push(p->right.get());
            }
            ++idx;
        }
    }
    return root;
}

bool valid_bounds(const BtNode* node, std::int64_t min_v, std::int64_t max_v) {
    if (!node) return true;
    std::int64_t v = static_cast<std::int64_t>(node->key);
    if (v <= min_v || v >= max_v) return false;
    return valid_bounds(node->left.get(), min_v, v) && valid_bounds(node->right.get(), v, max_v);
}
} // namespace

ThResult bst_validation(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null) {
    ThResult res;
    auto root = build_bt(tokens, is_null);
    res.found = valid_bounds(
        root.get(),
        static_cast<std::int64_t>(std::numeric_limits<int>::min()) - 1,
        static_cast<std::int64_t>(std::numeric_limits<int>::max()) + 1);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
