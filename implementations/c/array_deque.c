#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

algolens_status_t algolens_array_deque(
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
        algolens_ds_op_kind_t k = ops[i].kind;
        if (k == ALGOLENS_DS_OP_INSERT_FRONT || k == ALGOLENS_DS_OP_INSERT_REAR) {
            if (size >= capacity) { out->last_op_ok = 0; continue; }
            if (size == 0) { front = 0; rear = 0; }
            else if (k == ALGOLENS_DS_OP_INSERT_FRONT) { front = (front + capacity - 1) % capacity; }
            else { rear = (rear + 1) % capacity; }
            buf[k == ALGOLENS_DS_OP_INSERT_FRONT ? front : rear] = ops[i].value;
            size++;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        } else if (k == ALGOLENS_DS_OP_DELETE_FRONT || k == ALGOLENS_DS_OP_DELETE_REAR) {
            if (size == 0) { out->last_op_ok = 0; continue; }
            int is_front = (k == ALGOLENS_DS_OP_DELETE_FRONT);
            out->last_value = buf[is_front ? front : rear];
            size--;
            if (size == 0) { front = 0; rear = 0; }
            else if (is_front) { front = (front + 1) % capacity; }
            else { rear = (rear + capacity - 1) % capacity; }
            out->last_op_ok = 1;
        } else if (k == ALGOLENS_DS_OP_PEEK_FRONT || k == ALGOLENS_DS_OP_PEEK_REAR) {
            if (size == 0) { out->last_op_ok = 0; continue; }
            out->last_value = buf[k == ALGOLENS_DS_OP_PEEK_FRONT ? front : rear];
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
