#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <memory>

namespace algolens { namespace data_structures {

namespace {
struct Node {
    int data;
    std::unique_ptr<Node> next;
    explicit Node(int v, std::unique_ptr<Node> n = nullptr) : data(v), next(std::move(n)) {}
};
} // namespace

DsResult singly_linked_list_insert_beginning(const std::vector<int>& initial, const std::vector<DsOp>& ops) {
    DsResult res;
    std::unique_ptr<Node> head;
    Node* tail = nullptr;
    for (int v : initial) {
        auto node = std::make_unique<Node>(v);
        if (!head) { head = std::move(node); tail = head.get(); }
        else { tail->next = std::move(node); tail = tail->next.get(); }
    }
    for (const auto& op : ops) {
        if (op.kind == DsOpKind::INSERT_BEGINNING) {
            head = std::make_unique<Node>(op.value, std::move(head));
            if (!tail) tail = head.get();
            res.last_value = op.value;
            res.last_op_ok = true;
        }
    }
    for (Node* p = head.get(); p != nullptr; p = p->next.get()) res.values.push_back(p->data);
    while (head) head = std::move(head->next);
    return res;
}

}} // namespace algolens::data_structures
