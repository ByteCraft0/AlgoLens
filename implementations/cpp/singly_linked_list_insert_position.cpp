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

DsResult singly_linked_list_insert_position(const std::vector<int>& initial, const std::vector<DsOp>& ops) {
    DsResult res;
    std::unique_ptr<Node> head;
    Node* tail = nullptr;
    std::size_t size = 0;
    for (int v : initial) {
        auto node = std::make_unique<Node>(v);
        if (!head) { head = std::move(node); tail = head.get(); }
        else { tail->next = std::move(node); tail = tail->next.get(); }
        size++;
    }
    for (const auto& op : ops) {
        int pos = op.position;
        if (op.kind == DsOpKind::INSERT_BEGINNING) pos = 0;
        else if (op.kind == DsOpKind::INSERT_END) pos = static_cast<int>(size);
        else if (op.kind != DsOpKind::INSERT_POSITION) continue;

        if (pos < 0 || static_cast<std::size_t>(pos) > size) {
            res.last_op_ok = false;
            continue;
        }
        if (pos == 0) {
            head = std::make_unique<Node>(op.value, std::move(head));
            if (!tail) tail = head.get();
        } else {
            Node* prev = head.get();
            for (int k = 0; k < pos - 1; ++k) prev = prev->next.get();
            prev->next = std::make_unique<Node>(op.value, std::move(prev->next));
            if (!prev->next->next) tail = prev->next.get();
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
