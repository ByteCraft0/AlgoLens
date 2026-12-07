#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <cstdint>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
void bit_add(std::vector<std::int64_t>& bit, std::size_t n, std::size_t idx0, std::int64_t delta) {
    std::size_t i = idx0 + 1;
    while (i <= n) {
        bit[i] += delta;
        i += i & (~i + 1);
    }
}

std::int64_t bit_prefix(const std::vector<std::int64_t>& bit, std::size_t idx0) {
    std::int64_t sum = 0;
    std::size_t i = idx0 + 1;
    while (i > 0) {
        sum += bit[i];
        i -= i & (~i + 1);
    }
    return sum;
}
} // namespace

ThResult fenwick_tree(const std::vector<int>& initial, const std::vector<ThOp>& ops) {
    ThResult res;
    if (initial.empty()) {
        res.last_op_ok = ops.empty();
        return res;
    }
    std::size_t n = initial.size();
    std::vector<std::int64_t> bit(n + 1, 0);
    for (std::size_t i = 0; i < n; ++i) bit_add(bit, n, i, initial[i]);

    for (const auto& op : ops) {
        if (op.kind == ThOpKind::PREFIX_QUERY) {
            if (op.value < 0 || static_cast<std::size_t>(op.value) >= n) { res.last_op_ok = false; continue; }
            std::int64_t s = bit_prefix(bit, static_cast<std::size_t>(op.value));
            res.sum_value = s;
            res.last_value = static_cast<int>(s);
            res.values.push_back(static_cast<int>(s));
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::RANGE_QUERY) {
            if (op.value < 0 || op.arg2 < op.value || static_cast<std::size_t>(op.arg2) >= n) { res.last_op_ok = false; continue; }
            std::int64_t s = bit_prefix(bit, static_cast<std::size_t>(op.arg2)) -
                             (op.value > 0 ? bit_prefix(bit, static_cast<std::size_t>(op.value - 1)) : 0);
            res.sum_value = s;
            res.last_value = static_cast<int>(s);
            res.values.push_back(static_cast<int>(s));
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::POINT_UPDATE) {
            if (op.value < 0 || static_cast<std::size_t>(op.value) >= n) { res.last_op_ok = false; continue; }
            bit_add(bit, n, static_cast<std::size_t>(op.value), op.arg2);
            res.last_op_ok = true;
        }
    }
    return res;
}

} // namespace trees_hashing
} // namespace algolens
