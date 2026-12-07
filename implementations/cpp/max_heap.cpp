#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <utility>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
void sift_up(std::vector<int>& h, std::size_t idx) {
    while (idx > 0) {
        std::size_t p = (idx - 1) / 2;
        if (h[idx] > h[p]) { std::swap(h[idx], h[p]); idx = p; }
        else break;
    }
}

void sift_down(std::vector<int>& h, std::size_t idx) {
    std::size_t n = h.size();
    while (true) {
        std::size_t l = 2 * idx + 1, r = 2 * idx + 2, best = idx;
        if (l < n && h[l] > h[best]) best = l;
        if (r < n && h[r] > h[best]) best = r;
        if (best == idx) break;
        std::swap(h[idx], h[best]);
        idx = best;
    }
}
} // namespace

ThResult max_heap(const std::vector<int>& initial, const std::vector<ThOp>& ops) {
    ThResult res;
    std::vector<int> h = initial;
    for (std::size_t i = h.size() / 2; i > 0; --i) sift_down(h, i - 1);

    for (const auto& op : ops) {
        if (op.kind == ThOpKind::INSERT) {
            h.push_back(op.value);
            sift_up(h, h.size() - 1);
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::EXTRACT) {
            if (h.empty()) { res.last_op_ok = false; continue; }
            res.last_value = h.front();
            h.front() = h.back();
            h.pop_back();
            if (!h.empty()) sift_down(h, 0);
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::PEEK) {
            if (h.empty()) { res.last_op_ok = false; continue; }
            res.last_value = h.front();
            res.last_op_ok = true;
        }
    }
    res.values = std::move(h);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
