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

bool insert_bst(std::unique_ptr<BstNode>& root, int key) {
    if (!root) { root = std::make_unique<BstNode>(key); return true; }
    BstNode* curr = root.get();
    while (curr) {
        if (key == curr->key) return false;
        if (key < curr->key) {
            if (!curr->left) { curr->left = std::make_unique<BstNode>(key); return true; }
            curr = curr->left.get();
        } else {
            if (!curr->right) { curr->right = std::make_unique<BstNode>(key); return true; }
            curr = curr->right.get();
        }
    }
    return false;
}

bool delete_bst(std::unique_ptr<BstNode>& root, int key) {
    if (!root) return false;
    if (key < root->key) return delete_bst(root->left, key);
    if (key > root->key) return delete_bst(root->right, key);
    if (!root->left) { root = std::move(root->right); return true; }
    if (!root->right) { root = std::move(root->left); return true; }
    BstNode* succ = root->right.get();
    while (succ->left) succ = succ->left.get();
    root->key = succ->key;
    delete_bst(root->right, succ->key);
    return true;
}

void inorder_bst(const BstNode* node, std::vector<int>& out) {
    if (!node) return;
    inorder_bst(node->left.get(), out);
    out.push_back(node->key);
    inorder_bst(node->right.get(), out);
}
} // namespace

ThResult bst_deletion(const std::vector<int>& initial, const std::vector<ThOp>& ops) {
    ThResult res;
    std::unique_ptr<BstNode> root;
    for (int v : initial) insert_bst(root, v);
    for (const auto& op : ops) {
        if (op.kind == ThOpKind::INSERT) {
            res.last_op_ok = insert_bst(root, op.value);
        } else if (op.kind == ThOpKind::DELETE_KEY) {
            res.last_op_ok = delete_bst(root, op.value);
        }
        res.last_value = op.value;
    }
    inorder_bst(root.get(), res.values);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
