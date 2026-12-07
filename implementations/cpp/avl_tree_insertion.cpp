#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <algorithm>
#include <memory>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
struct AvlNode {
    int key;
    int height = 0;
    std::unique_ptr<AvlNode> left;
    std::unique_ptr<AvlNode> right;
    explicit AvlNode(int k) : key(k) {}
};

int h_of(const std::unique_ptr<AvlNode>& n) { return n ? n->height : -1; }
void update_h(AvlNode* n) { n->height = 1 + std::max(h_of(n->left), h_of(n->right)); }
int bf(const AvlNode* n) { return n ? h_of(n->left) - h_of(n->right) : 0; }

std::unique_ptr<AvlNode> rot_right(std::unique_ptr<AvlNode> y) {
    auto x = std::move(y->left);
    y->left = std::move(x->right);
    update_h(y.get());
    x->right = std::move(y);
    update_h(x.get());
    return x;
}

std::unique_ptr<AvlNode> rot_left(std::unique_ptr<AvlNode> x) {
    auto y = std::move(x->right);
    x->right = std::move(y->left);
    update_h(x.get());
    y->left = std::move(x);
    update_h(y.get());
    return y;
}

std::unique_ptr<AvlNode> avl_insert(std::unique_ptr<AvlNode> root, int key, bool& ok) {
    if (!root) { ok = true; return std::make_unique<AvlNode>(key); }
    if (key < root->key) root->left = avl_insert(std::move(root->left), key, ok);
    else if (key > root->key) root->right = avl_insert(std::move(root->right), key, ok);
    else { ok = false; return root; }

    update_h(root.get());
    int balance = bf(root.get());
    if (balance > 1 && key < root->left->key) return rot_right(std::move(root));
    if (balance < -1 && key > root->right->key) return rot_left(std::move(root));
    if (balance > 1 && key > root->left->key) {
        root->left = rot_left(std::move(root->left));
        return rot_right(std::move(root));
    }
    if (balance < -1 && key < root->right->key) {
        root->right = rot_right(std::move(root->right));
        return rot_left(std::move(root));
    }
    return root;
}

void inorder(const AvlNode* n, std::vector<int>& out) {
    if (!n) return;
    inorder(n->left.get(), out);
    out.push_back(n->key);
    inorder(n->right.get(), out);
}
} // namespace

ThResult avl_tree_insertion(const std::vector<int>& initial, const std::vector<ThOp>& ops) {
    ThResult res;
    std::unique_ptr<AvlNode> root;
    bool ok = true;
    for (int v : initial) root = avl_insert(std::move(root), v, ok);
    for (const auto& op : ops) {
        if (op.kind == ThOpKind::INSERT) {
            root = avl_insert(std::move(root), op.value, ok);
            res.last_op_ok = ok;
        }
    }
    res.last_value = h_of(root);
    inorder(root.get(), res.values);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
