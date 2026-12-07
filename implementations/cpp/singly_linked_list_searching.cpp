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

DsResult singly_linked_list_searching(const std::vector<int>& initial, int target) {
    DsResult res;
    std::unique_ptr<Node> head;
    Node* tail = nullptr;
    for (int v : initial) {
        auto node = std::make_unique<Node>(v);
        if (!head) { head = std::move(node); tail = head.get(); }
        else { tail->next = std::move(node); tail = tail->next.get(); }
    }
    int idx = 0;
    for (Node* p = head.get(); p != nullptr; p = p->next.get(), ++idx) {
        if (p->data == target) {
            res.found = true;
            res.position = idx;
            res.last_value = target;
            break;
        }
    }
    while (head) head = std::move(head->next);
    return res;
}

}} // namespace algolens::data_structures
