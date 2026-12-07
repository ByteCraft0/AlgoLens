#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

algolens_status_t algolens_circular_queue(
    size_t capacity, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out) {
    if (!out || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    if (capacity == 0 || capacity > 1000000u) return ALGOLENS_ERR_INVALID_ARG;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    int *buf = (int *)calloc(capacity, sizeof(int));
    if (!buf) return ALGOLENS_ERR_ALLOC;
    size_t front = 0;
    size_t rear = 0;
    size_t size = 0;

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_DS_OP_ENQUEUE) {
            if (size >= capacity) { out->last_op_ok = 0; continue; }
            if (size == 0) { front = 0; rear = 0; }
            else { rear = (rear + 1) % capacity; }
            buf[rear] = ops[i].value;
            size++;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_DS_OP_DEQUEUE) {
            if (size == 0) { out->last_op_ok = 0; continue; }
            out->last_value = buf[front];
            size--;
            if (size == 0) { front = 0; rear = 0; }
            else { front = (front + 1) % capacity; }
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_DS_OP_PEEK) {
            if (size == 0) { out->last_op_ok = 0; continue; }
            out->last_value = buf[front];
            out->last_op_ok = 1;
        }
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { free(buf); return ALGOLENS_ERR_ALLOC; }
        for (size_t k = 0; k < size; ++k) {
            out->values[k] = buf[(front + k) % capacity];
        }
        out->len = size;
    }

    free(buf);
    return ALGOLENS_OK;
}
