#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <memory>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
enum class Color { RED, BLACK };

struct RbNode {
    int key;
    Color color = Color::RED;
    std::unique_ptr<RbNode> left;
    std::unique_ptr<RbNode> right;
    RbNode* parent = nullptr;
    explicit RbNode(int k, RbNode* p) : key(k), parent(p) {}
};

void rot_left(std::unique_ptr<RbNode>& root, RbNode* x) {
    auto y = std::move(x->right);
    x->right = std::move(y->left);
    if (x->right) x->right->parent = x;
    y->parent = x->parent;

    std::unique_ptr<RbNode> x_owned;
    if (!x->parent) x_owned = std::move(root);
    else if (x == x->parent->left.get()) x_owned = std::move(x->parent->left);
    else x_owned = std::move(x->parent->right);

    y->left = std::move(x_owned);
    x->parent = y.get();

    if (!y->parent) root = std::move(y);
    else if (!y->parent->left) y->parent->left = std::move(y);
    else y->parent->right = std::move(y);
}

void rot_right(std::unique_ptr<RbNode>& root, RbNode* y) {
    auto x = std::move(y->left);
    y->left = std::move(x->right);
    if (y->left) y->left->parent = y;
    x->parent = y->parent;

    std::unique_ptr<RbNode> y_owned;
    if (!y->parent) y_owned = std::move(root);
    else if (y == y->parent->left.get()) y_owned = std::move(y->parent->left);
    else y_owned = std::move(y->parent->right);

    x->right = std::move(y_owned);
    y->parent = x.get();

    if (!x->parent) root = std::move(x);
    else if (!x->parent->left) x->parent->left = std::move(x);
    else x->parent->right = std::move(x);
}

void fixup(std::unique_ptr<RbNode>& root, RbNode* z) {
    while (z != root.get() && z->parent->color == Color::RED) {
        RbNode* p = z->parent;
        RbNode* g = p->parent;
        if (p == g->left.get()) {
            RbNode* u = g->right.get();
            if (u && u->color == Color::RED) {
                p->color = Color::BLACK;
                u->color = Color::BLACK;
                g->color = Color::RED;
                z = g;
            } else {
                if (z == p->right.get()) {
                    z = p;
                    rot_left(root, z);
                    p = z->parent;
                }
                p->color = Color::BLACK;
                g->color = Color::RED;
                rot_right(root, g);
            }
        } else {
            RbNode* u = g->left.get();
            if (u && u->color == Color::RED) {
                p->color = Color::BLACK;
                u->color = Color::BLACK;
                g->color = Color::RED;
                z = g;
            } else {
                if (z == p->left.get()) {
                    z = p;
                    rot_right(root, z);
                    p = z->parent;
                }
                p->color = Color::BLACK;
                g->color = Color::RED;
                rot_left(root, g);
            }
        }
    }
    root->color = Color::BLACK;
}

bool rb_insert(std::unique_ptr<RbNode>& root, int key) {
    RbNode* curr = root.get();
    RbNode* parent = nullptr;
    while (curr) {
        parent = curr;
        if (key == curr->key) return false;
        curr = (key < curr->key) ? curr->left.get() : curr->right.get();
    }
    auto node = std::make_unique<RbNode>(key, parent);
    RbNode* raw = node.get();
    if (!parent) root = std::move(node);
    else if (key < parent->key) parent->left = std::move(node);
    else parent->right = std::move(node);
    fixup(root, raw);
    return true;
}

void inorder(const RbNode* n, std::vector<int>& out) {
    if (!n) return;
    inorder(n->left.get(), out);
    out.push_back(n->key);
    inorder(n->right.get(), out);
}
} // namespace

ThResult red_black_tree_insertion(const std::vector<int>& initial, const std::vector<ThOp>& ops) {
    ThResult res;
    std::unique_ptr<RbNode> root;
    for (int v : initial) rb_insert(root, v);
    for (const auto& op : ops) {
        if (op.kind == ThOpKind::INSERT) {
            res.last_op_ok = rb_insert(root, op.value);
        }
    }
    inorder(root.get(), res.values);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
