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

DsResult doubly_linked_list_insertion(const std::vector<int>& initial, const std::vector<DsOp>& ops) {
    DsResult res;
    std::unique_ptr<Node> head;
    Node* tail = nullptr;
    std::size_t size = 0;
    for (int v : initial) {
        auto node = std::make_unique<Node>(v);
        node->prev = tail;
        if (!head) { head = std::move(node); tail = head.get(); }
        else { tail->next = std::move(node); tail = tail->next.get(); }
        size++;
    }
    for (const auto& op : ops) {
        int pos = op.position;
        if (op.kind == DsOpKind::INSERT_BEGINNING) pos = 0;
        else if (op.kind == DsOpKind::INSERT_END) pos = static_cast<int>(size);
        else if (op.kind != DsOpKind::INSERT_POSITION) continue;
        if (pos < 0 || static_cast<std::size_t>(pos) > size) { res.last_op_ok = false; continue; }

        auto node = std::make_unique<Node>(op.value);
        if (size == 0) {
            head = std::move(node);
            tail = head.get();
        } else if (pos == 0) {
            node->next = std::move(head);
            node->next->prev = node.get();
            head = std::move(node);
        } else if (static_cast<std::size_t>(pos) == size) {
            node->prev = tail;
            tail->next = std::move(node);
            tail = tail->next.get();
        } else {
            Node* p = head.get();
            for (int k = 0; k < pos - 1; ++k) p = p->next.get();
            node->prev = p;
            node->next = std::move(p->next);
            node->next->prev = node.get();
            p->next = std::move(node);
        }
        size++;
        res.last_value = op.value;
        res.last_op_ok = true;
    }
    for (Node* p = head.get(); p != nullptr; p = p->next.get()) res.values.push_back(p->data);
    while (head) head = std::move(head->next);
    return res;
}

}} // namespace algolens::data_structures
