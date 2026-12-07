#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <memory>

namespace algolens { namespace data_structures {

namespace {
struct Node {
    int data;
    std::unique_ptr<Node> next;
    Node(int v, std::unique_ptr<Node> n) : data(v), next(std::move(n)) {}
};
} // namespace

DsResult linked_stack(const std::vector<DsOp>& ops) {
    DsResult res;
    std::unique_ptr<Node> top;
    for (const auto& op : ops) {
        if (op.kind == DsOpKind::PUSH) {
            top = std::make_unique<Node>(op.value, std::move(top));
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::POP) {
            if (!top) { res.last_op_ok = false; continue; }
            res.last_value = top->data;
            top = std::move(top->next);
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::PEEK) {
            if (!top) { res.last_op_ok = false; continue; }
            res.last_value = top->data;
            res.last_op_ok = true;
        }
    }
    for (Node* p = top.get(); p != nullptr; p = p->next.get()) res.values.push_back(p->data);
    while (top) top = std::move(top->next);
    return res;
}

}} // namespace algolens::data_structures
