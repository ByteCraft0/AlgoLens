#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <stdexcept>

namespace algolens { namespace data_structures {

DsResult array_deque(std::size_t capacity, const std::vector<DsOp>& ops) {
    if (capacity == 0 || capacity > 1000000u) throw std::invalid_argument("Invalid deque capacity");
    DsResult res;
    std::vector<int> buf(capacity, 0);
    std::size_t front = 0, rear = 0, size = 0;

    for (const auto& op : ops) {
        if (op.kind == DsOpKind::INSERT_FRONT || op.kind == DsOpKind::INSERT_REAR) {
            if (size >= capacity) { res.last_op_ok = false; continue; }
            if (size == 0) { front = 0; rear = 0; }
            else if (op.kind == DsOpKind::INSERT_FRONT) { front = (front + capacity - 1) % capacity; }
            else { rear = (rear + 1) % capacity; }
            buf[op.kind == DsOpKind::INSERT_FRONT ? front : rear] = op.value;
            size++;
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::DELETE_FRONT || op.kind == DsOpKind::DELETE_REAR) {
            if (size == 0) { res.last_op_ok = false; continue; }
            bool is_front = (op.kind == DsOpKind::DELETE_FRONT);
            res.last_value = buf[is_front ? front : rear];
            size--;
            if (size == 0) { front = 0; rear = 0; }
            else if (is_front) { front = (front + 1) % capacity; }
            else { rear = (rear + capacity - 1) % capacity; }
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::PEEK_FRONT || op.kind == DsOpKind::PEEK_REAR) {
            if (size == 0) { res.last_op_ok = false; continue; }
            res.last_value = buf[op.kind == DsOpKind::PEEK_FRONT ? front : rear];
            res.last_op_ok = true;
        }
    }
    for (std::size_t k = 0; k < size; ++k) res.values.push_back(buf[(front + k) % capacity]);
    return res;
}

}} // namespace algolens::data_structures
