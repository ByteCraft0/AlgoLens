#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <stdexcept>

namespace algolens { namespace data_structures {

DsResult circular_queue(std::size_t capacity, const std::vector<DsOp>& ops) {
    if (capacity == 0 || capacity > 1000000u) throw std::invalid_argument("Invalid queue capacity");
    DsResult res;
    std::vector<int> buf(capacity, 0);
    std::size_t front = 0, rear = 0, size = 0;

    for (const auto& op : ops) {
        if (op.kind == DsOpKind::ENQUEUE) {
            if (size >= capacity) { res.last_op_ok = false; continue; }
            if (size == 0) { front = 0; rear = 0; }
            else { rear = (rear + 1) % capacity; }
            buf[rear] = op.value;
            size++;
            res.last_value = op.value;
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::DEQUEUE) {
            if (size == 0) { res.last_op_ok = false; continue; }
            res.last_value = buf[front];
            size--;
            if (size == 0) { front = 0; rear = 0; }
            else { front = (front + 1) % capacity; }
            res.last_op_ok = true;
        } else if (op.kind == DsOpKind::PEEK) {
            if (size == 0) { res.last_op_ok = false; continue; }
            res.last_value = buf[front];
            res.last_op_ok = true;
        }
    }
    for (std::size_t k = 0; k < size; ++k) res.values.push_back(buf[(front + k) % capacity]);
    return res;
}

}} // namespace algolens::data_structures
