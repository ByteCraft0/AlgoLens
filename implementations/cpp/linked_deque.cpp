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

DsResult linked_deque(const std::vector<DsOp>& ops) {
    DsResult res;
    std::unique_ptr<Node> head;
    Node* tail = nullptr;
    std::size_t size = 0;

    for (const auto& op : ops) {
        if (op.kind == DsOpKind::INSERT_FRONT || op.kind == DsOpKind::INSERT_REAR) {
            auto node = std::make_unique<Node>(op.value);
            if (size == 0) {
                head = std::move(node);
                tail = head.get();
            } else if (op.kind == DsOpKind::INSERT_FRONT) {
                node->next = std::move(head);
                node->next->prev = node.get();
                head = std::move(node);
            } else {
                node->prev = tail;
                tail->next = std::move(node);
                tail = tail->next.get();
            }
            size++;
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::DELETE_FRONT || op.kind == DsOpKind::DELETE_REAR) {
            if (size == 0) { res.last_op_ok = false; continue; }
            if (size == 1) {
                res.last_value = head->data;
                head.reset();
                tail = nullptr;
            } else if (op.kind == DsOpKind::DELETE_FRONT) {
                res.last_value = head->data;
                head = std::move(head->next);
                head->prev = nullptr;
            } else {
                res.last_value = tail->data;
                Node* new_tail = tail->prev;
                new_tail->next.reset();
                tail = new_tail;
            }
            size--;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::PEEK_FRONT || op.kind == DsOpKind::PEEK_REAR) {
            if (size == 0) { res.last_op_ok = false; continue; }
            res.last_value = (op.kind == DsOpKind::PEEK_FRONT) ? head->data : tail->data;
            res.last_op_ok = true;
        }
    }
    for (Node* p = head.get(); p != nullptr; p = p->next.get()) res.values.push_back(p->data);
    while (head) head = std::move(head->next);
    return res;
}

}} // namespace algolens::data_structures
