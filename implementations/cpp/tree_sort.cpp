#include <memory>
#include <vector>

struct Node {
    int val;
    std::unique_ptr<Node> left, right;
    explicit Node(int v) : val(v) {}
};

void inorder(const Node* node, std::vector<int>& out) {
    if (!node) return;
    inorder(node->left.get(), out);
    out.push_back(node->val);
    inorder(node->right.get(), out);
}

void treeSort(std::vector<int>& arr) {
    if (arr.size() <= 1) return;
    std::unique_ptr<Node> root;
    for (int v : arr) {
        if (!root) { root = std::make_unique<Node>(v); continue; }
        Node* curr = root.get();
        while (true) {
            if (v < curr->val) {
                if (!curr->left) { curr->left = std::make_unique<Node>(v); break; }
                curr = curr->left.get();
            } else {
                if (!curr->right) { curr->right = std::make_unique<Node>(v); break; }
                curr = curr->right.get();
            }
        }
    }
    arr.clear();
    inorder(root.get(), arr);
}
