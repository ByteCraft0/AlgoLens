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

DsResult linked_queue(const std::vector<DsOp>& ops) {
    DsResult res;
    std::unique_ptr<Node> front;
    Node* rear = nullptr;
    for (const auto& op : ops) {
        if (op.kind == DsOpKind::ENQUEUE) {
            auto node = std::make_unique<Node>(op.value);
            if (!front) { front = std::move(node); rear = front.get(); }
            else { rear->next = std::move(node); rear = rear->next.get(); }
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::DEQUEUE) {
            if (!front) { res.last_op_ok = false; continue; }
            res.last_value = front->data;
            front = std::move(front->next);
            if (!front) rear = nullptr;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::PEEK) {
            if (!front) { res.last_op_ok = false; continue; }
            res.last_value = front->data;
            res.last_op_ok = true;
        }
    }
    for (Node* p = front.get(); p != nullptr; p = p->next.get()) res.values.push_back(p->data);
    while (front) front = std::move(front->next);
    return res;
}

}} // namespace algolens::data_structures
