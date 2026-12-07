#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <memory>

namespace algolens { namespace data_structures {

namespace {
struct Node {
    int data;
    std::unique_ptr<Node> next;
    explicit Node(int v) : data(v), next(nullptr) {}
};
} // namespace

DsResult singly_linked_list_reversal(const std::vector<int>& initial) {
    DsResult res;
    std::unique_ptr<Node> head;
    Node* tail = nullptr;
    for (int v : initial) {
        auto node = std::make_unique<Node>(v);
        if (!head) { head = std::move(node); tail = head.get(); }
        else { tail->next = std::move(node); tail = tail->next.get(); }
    }

    std::unique_ptr<Node> prev = nullptr;
    std::unique_ptr<Node> curr = std::move(head);
    while (curr) {
        auto next = std::move(curr->next);
        curr->next = std::move(prev);
        prev = std::move(curr);
        curr = std::move(next);
    }
    head = std::move(prev);

    for (Node* p = head.get(); p != nullptr; p = p->next.get()) res.values.push_back(p->data);
    while (head) head = std::move(head->next);
    return res;
}

}} // namespace algolens::data_structures
