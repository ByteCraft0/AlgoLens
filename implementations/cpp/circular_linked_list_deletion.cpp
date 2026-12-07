#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <memory>
#include <vector>

namespace algolens { namespace data_structures {

namespace {
struct Node {
    int data;
    Node* next = nullptr;
    explicit Node(int v) : data(v) {}
};
} // namespace

DsResult circular_linked_list_deletion(const std::vector<int>& initial, const std::vector<DsOp>& ops) {
    DsResult res;
    std::vector<std::unique_ptr<Node>> arena;
    Node* head = nullptr;
    Node* tail = nullptr;
    std::size_t size = 0;

    for (int v : initial) {
        arena.push_back(std::make_unique<Node>(v));
        Node* p = arena.back().get();
        if (!head) { head = p; tail = p; p->next = p; }
        else { tail->next = p; tail = p; tail->next = head; }
        size++;
    }
    for (const auto& op : ops) {
        if (size == 0) { res.last_op_ok = false; continue; }
        int pos = -1;
        if (op.kind == DsOpKind::DELETE_BEGINNING) pos = 0;
        else if (op.kind == DsOpKind::DELETE_END) pos = static_cast<int>(size) - 1;
        else if (op.kind == DsOpKind::DELETE_POSITION) pos = op.position;
        else continue;
        if (pos < 0 || static_cast<std::size_t>(pos) >= size) { res.last_op_ok = false; continue; }

        Node* target = nullptr;
        if (size == 1) {
            target = head; head = nullptr; tail = nullptr;
        } else if (pos == 0) {
            target = head; head = head->next; tail->next = head;
        } else {
            Node* prev = head;
            for (int k = 0; k < pos - 1; ++k) prev = prev->next;
            target = prev->next;
            prev->next = target->next;
            if (target == tail) tail = prev;
        }
        res.last_value = target->data;
        res.last_op_ok = true;
        size--;
    }
    if (size > 0 && head) {
        Node* p = head;
        std::size_t count = 0;
        do {
            res.values.push_back(p->data);
            p = p->next;
            count++;
        } while (p != head && count < size);
    }
    return res;
}

}} // namespace algolens::data_structures
