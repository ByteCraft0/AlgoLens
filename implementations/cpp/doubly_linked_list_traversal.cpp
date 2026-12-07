#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <memory>

namespace algolens { namespace data_structures {

namespace {
struct Node {
    int data;
    Node* prev = nullptr;
    std::unique_ptr<Node> next;
    explicit Node(int v) : data(v) {}
};
} // namespace

DsResult doubly_linked_list_traversal(const std::vector<int>& initial, bool backward) {
    DsResult res;
    std::unique_ptr<Node> head;
    Node* tail = nullptr;
    for (int v : initial) {
        auto node = std::make_unique<Node>(v);
        node->prev = tail;
        if (!head) { head = std::move(node); tail = head.get(); }
        else { tail->next = std::move(node); tail = tail->next.get(); }
    }
    if (backward) {
        for (Node* p = tail; p != nullptr; p = p->prev) res.values.push_back(p->data);
    } else {
        for (Node* p = head.get(); p != nullptr; p = p->next.get()) res.values.push_back(p->data);
    }
    while (head) head = std::move(head->next);
    return res;
}

}} // namespace algolens::data_structures
