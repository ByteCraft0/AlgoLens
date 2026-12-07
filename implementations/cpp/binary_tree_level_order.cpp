#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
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
} // namespace

ThResult binary_tree_level_order(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null) {
    ThResult res;
    auto root = build_bt(tokens, is_null);
    if (!root) return res;
    std::queue<const BtNode*> q;
    q.push(root.get());
    while (!q.empty()) {
        const BtNode* curr = q.front();
        q.pop();
        res.values.push_back(curr->key);
        if (curr->left) q.push(curr->left.get());
        if (curr->right) q.push(curr->right.get());
    }
    return res;
}

} // namespace trees_hashing
} // namespace algolens
