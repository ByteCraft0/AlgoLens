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

DsResult circular_linked_list_insertion(const std::vector<int>& initial, const std::vector<DsOp>& ops) {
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
        int pos = op.position;
        if (op.kind == DsOpKind::INSERT_BEGINNING) pos = 0;
        else if (op.kind == DsOpKind::INSERT_END) pos = static_cast<int>(size);
        else if (op.kind != DsOpKind::INSERT_POSITION) continue;
        if (pos < 0 || static_cast<std::size_t>(pos) > size) { res.last_op_ok = false; continue; }

        arena.push_back(std::make_unique<Node>(op.value));
        Node* temp = arena.back().get();
        if (size == 0) {
            head = temp; tail = temp; temp->next = temp;
        } else if (pos == 0) {
            temp->next = head; head = temp; tail->next = head;
        } else if (static_cast<std::size_t>(pos) == size) {
            tail->next = temp; tail = temp; tail->next = head;
        } else {
            Node* prev = head;
            for (int k = 0; k < pos - 1; ++k) prev = prev->next;
            temp->next = prev->next;
            prev->next = temp;
        }
        size++;
        res.last_value = op.value;
        res.last_op_ok = true;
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
