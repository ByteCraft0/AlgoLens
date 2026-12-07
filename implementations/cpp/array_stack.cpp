#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <stdexcept>

namespace algolens { namespace data_structures {

DsResult array_stack(std::size_t capacity, const std::vector<DsOp>& ops) {
    if (capacity == 0 || capacity > 1000000u) throw std::invalid_argument("Invalid stack capacity");
    DsResult res;
    std::vector<int> buf(capacity, 0);
    std::size_t size = 0;

    for (const auto& op : ops) {
        if (op.kind == DsOpKind::PUSH) {
            if (size >= capacity) { res.last_op_ok = false; continue; }
            buf[size++] = op.value;
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::POP) {
            if (size == 0) { res.last_op_ok = false; continue; }
            res.last_value = buf[--size];
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::PEEK) {
            if (size == 0) { res.last_op_ok = false; continue; }
            res.last_value = buf[size - 1];
            res.last_op_ok = true;
        }
    }
    res.values.assign(buf.begin(), buf.begin() + static_cast<std::ptrdiff_t>(size));
    return res;
}

}} // namespace algolens::data_structures
