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

DsResult doubly_linked_list_deletion(const std::vector<int>& initial, const std::vector<DsOp>& ops) {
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
        if (size == 0) { res.last_op_ok = false; continue; }
        int pos = -1;
        if (op.kind == DsOpKind::DELETE_BEGINNING) pos = 0;
        else if (op.kind == DsOpKind::DELETE_END) pos = static_cast<int>(size) - 1;
        else if (op.kind == DsOpKind::DELETE_POSITION) pos = op.position;
        else if (op.kind == DsOpKind::DELETE_VALUE) {
            int idx = 0;
            for (Node* p = head.get(); p != nullptr; p = p->next.get(), ++idx) {
                if (p->data == op.value) { pos = idx; break; }
            }
        } else continue;
        if (pos < 0 || static_cast<std::size_t>(pos) >= size) { res.last_op_ok = false; continue; }

        if (pos == 0) {
            res.last_value = head->data;
            head = std::move(head->next);
            if (head) head->prev = nullptr;
            else tail = nullptr;
        } else {
            Node* prev = head.get();
            for (int k = 0; k < pos - 1; ++k) prev = prev->next.get();
            Node* target = prev->next.get();
            res.last_value = target->data;
            if (target->next) {
                target->next->prev = prev;
                prev->next = std::move(target->next);
            } else {
                prev->next.reset();
                tail = prev;
            }
        }
        size--;
        res.last_op_ok = true;
    }
    for (Node* p = head.get(); p != nullptr; p = p->next.get()) res.values.push_back(p->data);
    while (head) head = std::move(head->next);
    return res;
}

}} // namespace algolens::data_structures
