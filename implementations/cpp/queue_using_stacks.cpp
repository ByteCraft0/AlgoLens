#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <vector>

namespace algolens { namespace data_structures {

DsResult queue_using_stacks(const std::vector<DsOp>& ops) {
    DsResult res;
    std::vector<int> in_stack;
    std::vector<int> out_stack;

    for (const auto& op : ops) {
        if (op.kind == DsOpKind::ENQUEUE) {
            in_stack.push_back(op.value);
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::DEQUEUE || op.kind == DsOpKind::PEEK) {
            if (in_stack.empty() && out_stack.empty()) { res.last_op_ok = false; continue; }
            if (out_stack.empty()) {
                while (!in_stack.empty()) {
                    out_stack.push_back(in_stack.back());
                    in_stack.pop_back();
                }
            }
            if (op.kind == DsOpKind::PEEK) {
                res.last_value = out_stack.back();
            } else {
                res.last_value = out_stack.back();
                out_stack.pop_back();
            }
            res.last_op_ok = true;
        }
    }
    for (auto it = out_stack.rbegin(); it != out_stack.rend(); ++it) res.values.push_back(*it);
    for (int v : in_stack) res.values.push_back(v);
    return res;
}

}} // namespace algolens::data_structures
