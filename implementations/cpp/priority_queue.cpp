#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <utility>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
struct PqItem {
    int value;
    int priority;
    std::size_t seq;
};

bool pq_less(const PqItem& a, const PqItem& b) {
    if (a.priority != b.priority) return a.priority < b.priority;
    return a.seq < b.seq;
}

void sift_up(std::vector<PqItem>& h, std::size_t idx) {
    while (idx > 0) {
        std::size_t p = (idx - 1) / 2;
        if (pq_less(h[idx], h[p])) { std::swap(h[idx], h[p]); idx = p; }
        else break;
    }
}

void sift_down(std::vector<PqItem>& h, std::size_t idx) {
    std::size_t n = h.size();
    while (true) {
        std::size_t l = 2 * idx + 1, r = 2 * idx + 2, best = idx;
        if (l < n && pq_less(h[l], h[best])) best = l;
        if (r < n && pq_less(h[r], h[best])) best = r;
        if (best == idx) break;
        std::swap(h[idx], h[best]);
        idx = best;
    }
}
} // namespace

ThResult priority_queue(const std::vector<ThOp>& ops) {
    ThResult res;
    std::vector<PqItem> h;
    std::size_t seq = 1;
    for (const auto& op : ops) {
        if (op.kind == ThOpKind::INSERT) {
            h.push_back({op.value, op.arg2, seq++});
            sift_up(h, h.size() - 1);
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::EXTRACT) {
            if (h.empty()) { res.last_op_ok = false; continue; }
            res.last_value = h.front().value;
            h.front() = h.back();
            h.pop_back();
            if (!h.empty()) sift_down(h, 0);
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::PEEK) {
            if (h.empty()) { res.last_op_ok = false; continue; }
            res.last_value = h.front().value;
            res.last_op_ok = true;
        }
    }
    for (const auto& item : h) res.values.push_back(item.value);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
