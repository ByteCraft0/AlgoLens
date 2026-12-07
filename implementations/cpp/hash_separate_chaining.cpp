#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <algorithm>
#include <cstdint>
#include <list>
#include <stdexcept>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
std::size_t norm_mod(int key, std::size_t m) {
    std::int64_t mm = static_cast<std::int64_t>(m);
    return static_cast<std::size_t>(((static_cast<std::int64_t>(key) % mm) + mm) % mm);
}
} // namespace

ThResult hash_separate_chaining(std::size_t capacity, const std::vector<ThOp>& ops) {
    if (capacity == 0 || capacity > 1000000u) throw std::invalid_argument("Invalid capacity.");
    ThResult res;
    std::vector<std::list<int>> buckets(capacity);
    std::size_t count = 0;

    for (const auto& op : ops) {
        std::size_t b = norm_mod(op.value, capacity);
        auto& chain = buckets[b];
        if (op.kind == ThOpKind::INSERT) {
            if (std::find(chain.begin(), chain.end(), op.value) != chain.end()) {
                res.last_op_ok = false;
                continue;
            }
            chain.push_front(op.value);
            ++count;
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::SEARCH) {
            res.found = std::find(chain.begin(), chain.end(), op.value) != chain.end();
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::DELETE_KEY) {
            auto it = std::find(chain.begin(), chain.end(), op.value);
            if (it == chain.end()) { res.last_op_ok = false; continue; }
            chain.erase(it);
            --count;
            res.last_op_ok = true;
        }
    }
    res.last_value = static_cast<int>(count);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
