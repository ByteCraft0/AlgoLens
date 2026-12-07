#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <algorithm>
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

int diam_dfs(const BtNode* node, int& best) {
    if (!node) return -1;
    int lh = diam_dfs(node->left.get(), best);
    int rh = diam_dfs(node->right.get(), best);
    best = std::max(best, lh + rh + 2);
    return 1 + std::max(lh, rh);
}
} // namespace

ThResult binary_tree_diameter(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null) {
    ThResult res;
    auto root = build_bt(tokens, is_null);
    int best = 0;
    diam_dfs(root.get(), best);
    res.last_value = best;
    return res;
}

} // namespace trees_hashing
} // namespace algolens
