#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <cstdint>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
void seg_build(std::vector<std::int64_t>& tree, const std::vector<int>& arr, std::size_t node, std::size_t l, std::size_t r) {
    if (l == r) { tree[node] = arr[l]; return; }
    std::size_t mid = l + (r - l) / 2;
    seg_build(tree, arr, node * 2, l, mid);
    seg_build(tree, arr, node * 2 + 1, mid + 1, r);
    tree[node] = tree[node * 2] + tree[node * 2 + 1];
}

void seg_update(std::vector<std::int64_t>& tree, std::size_t node, std::size_t l, std::size_t r, std::size_t idx, int val) {
    if (l == r) { tree[node] = val; return; }
    std::size_t mid = l + (r - l) / 2;
    if (idx <= mid) seg_update(tree, node * 2, l, mid, idx, val);
    else seg_update(tree, node * 2 + 1, mid + 1, r, idx, val);
    tree[node] = tree[node * 2] + tree[node * 2 + 1];
}

std::int64_t seg_query(const std::vector<std::int64_t>& tree, std::size_t node, std::size_t l, std::size_t r, std::size_t ql, std::size_t qr) {
    if (qr < l || r < ql) return 0;
    if (ql <= l && r <= qr) return tree[node];
    std::size_t mid = l + (r - l) / 2;
    return seg_query(tree, node * 2, l, mid, ql, qr) + seg_query(tree, node * 2 + 1, mid + 1, r, ql, qr);
}
} // namespace

ThResult segment_tree(const std::vector<int>& initial, const std::vector<ThOp>& ops) {
    ThResult res;
    if (initial.empty()) {
        res.last_op_ok = ops.empty();
        return res;
    }
    std::size_t n = initial.size();
    std::vector<std::int64_t> tree(4 * n, 0);
    seg_build(tree, initial, 1, 0, n - 1);

    for (const auto& op : ops) {
        if (op.kind == ThOpKind::RANGE_QUERY) {
            if (op.value < 0 || op.arg2 < op.value || static_cast<std::size_t>(op.arg2) >= n) {
                res.last_op_ok = false;
                continue;
            }
            std::int64_t s = seg_query(tree, 1, 0, n - 1, static_cast<std::size_t>(op.value), static_cast<std::size_t>(op.arg2));
            res.sum_value = s;
            res.last_value = static_cast<int>(s);
            res.values.push_back(static_cast<int>(s));
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::POINT_UPDATE) {
            if (op.value < 0 || static_cast<std::size_t>(op.value) >= n) {
                res.last_op_ok = false;
                continue;
            }
            seg_update(tree, 1, 0, n - 1, static_cast<std::size_t>(op.value), op.arg2);
            res.last_op_ok = true;
        }
    }
    return res;
}

} // namespace trees_hashing
} // namespace algolens
