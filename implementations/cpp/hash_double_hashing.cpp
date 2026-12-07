#include "../../libraries/cpp/include/algolens/trees_hashing.hpp"
#include <cstdint>
#include <stdexcept>
#include <vector>

namespace algolens {
namespace trees_hashing {

namespace {
enum class SlotState { EMPTY, OCCUPIED, DELETED };
std::size_t norm_mod(int key, std::size_t m) {
    std::int64_t mm = static_cast<std::int64_t>(m);
    return static_cast<std::size_t>(((static_cast<std::int64_t>(key) % mm) + mm) % mm);
}

std::size_t largest_prime_lt(std::size_t n) {
    for (std::size_t c = n > 1 ? n - 1 : 1; c >= 2; --c) {
        bool prime = true;
        for (std::size_t d = 2; d * d <= c; ++d) {
            if (c % d == 0) { prime = false; break; }
        }
        if (prime) return c;
    }
    return 1;
}
} // namespace

ThResult hash_double_hashing(std::size_t capacity, const std::vector<ThOp>& ops) {
    if (capacity == 0 || capacity > 1000000u) throw std::invalid_argument("Invalid capacity.");
    ThResult res;
    std::vector<int> keys(capacity, 0);
    std::vector<SlotState> state(capacity, SlotState::EMPTY);
    std::size_t prime_r = largest_prime_lt(capacity);
    std::size_t count = 0;

    for (const auto& op : ops) {
        std::size_t h1 = norm_mod(op.value, capacity);
        std::size_t h2 = prime_r - norm_mod(op.value, prime_r);
        if (h2 == 0) h2 = 1;

        if (op.kind == ThOpKind::INSERT) {
            std::size_t first_tomb = capacity;
            bool done = false, dup = false;
            for (std::size_t s = 0; s < capacity; ++s) {
                std::size_t idx = (h1 + (s * h2) % capacity) % capacity;
                if (state[idx] == SlotState::EMPTY) {
                    std::size_t target = (first_tomb < capacity) ? first_tomb : idx;
                    keys[target] = op.value;
                    state[target] = SlotState::OCCUPIED;
                    ++count;
                    done = true;
                    break;
                }
                if (state[idx] == SlotState::OCCUPIED && keys[idx] == op.value) { dup = true; break; }
                if (state[idx] == SlotState::DELETED && first_tomb == capacity) first_tomb = idx;
            }
            if (!done && !dup && first_tomb < capacity) {
                keys[first_tomb] = op.value;
                state[first_tomb] = SlotState::OCCUPIED;
                ++count;
                done = true;
            }
            res.last_op_ok = done;
        } else if (op.kind == ThOpKind::SEARCH) {
            bool found = false;
            for (std::size_t s = 0; s < capacity; ++s) {
                std::size_t idx = (h1 + (s * h2) % capacity) % capacity;
                if (state[idx] == SlotState::EMPTY) break;
                if (state[idx] == SlotState::OCCUPIED && keys[idx] == op.value) { found = true; break; }
            }
            res.found = found;
            res.last_op_ok = true;
        } else if (op.kind == ThOpKind::DELETE_KEY) {
            bool del = false;
            for (std::size_t s = 0; s < capacity; ++s) {
                std::size_t idx = (h1 + (s * h2) % capacity) % capacity;
                if (state[idx] == SlotState::EMPTY) break;
                if (state[idx] == SlotState::OCCUPIED && keys[idx] == op.value) {
                    state[idx] = SlotState::DELETED;
                    --count;
                    del = true;
                    break;
                }
            }
            res.last_op_ok = del;
        }
    }
    res.last_value = static_cast<int>(count);
    return res;
}

} // namespace trees_hashing
} // namespace algolens
