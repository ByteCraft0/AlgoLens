#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <memory>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
struct BstNode {
    int key;
    std::unique_ptr<BstNode> left;
    std::unique_ptr<BstNode> right;
    explicit BstNode(int k) : key(k) {}
};

void insert_bst(std::unique_ptr<BstNode>& root, int key) {
    if (!root) { root = std::make_unique<BstNode>(key); return; }
    BstNode* curr = root.get();
    while (curr) {
        if (key == curr->key) return;
        if (key < curr->key) {
            if (!curr->left) { curr->left = std::make_unique<BstNode>(key); return; }
            curr = curr->left.get();
        } else {
            if (!curr->right) { curr->right = std::make_unique<BstNode>(key); return; }
            curr = curr->right.get();
        }
    }
}
} // namespace

ThResult bst_searching(const std::vector<int>& initial, int target) {
    ThResult res;
    std::unique_ptr<BstNode> root;
    for (int v : initial) insert_bst(root, v);
    const BstNode* curr = root.get();
    while (curr) {
        if (target == curr->key) {
            res.found = true;
            res.last_value = curr->key;
            break;
        }
        curr = (target < curr->key) ? curr->left.get() : curr->right.get();
    }
    return res;
}

} // namespace trees_hashing
} // namespace algolens
