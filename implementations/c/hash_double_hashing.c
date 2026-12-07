#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

enum { SLOT_EMPTY = 0, SLOT_OCCUPIED = 1, SLOT_DELETED = 2 };

static size_t norm_mod(int key, size_t m) {
    int64_t r = ((int64_t)key % (int64_t)m + (int64_t)m) % (int64_t)m;
    return (size_t)r;
}

static size_t largest_prime_lt(size_t n) {
    for (size_t c = n > 1 ? n - 1 : 1; c >= 2; --c) {
        int prime = 1;
        for (size_t d = 2; d * d <= c; ++d) {
            if (c % d == 0) { prime = 0; break; }
        }
        if (prime) return c;
    }
    return 1;
}

algolens_status_t algolens_hash_double_hashing(
    size_t capacity, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    if (capacity == 0 || capacity > 1000000u) return ALGOLENS_ERR_INVALID_ARG;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    int *keys = (int *)calloc(capacity, sizeof(int));
    unsigned char *status = (unsigned char *)calloc(capacity, sizeof(unsigned char));
    if (!keys || !status) { free(keys); free(status); return ALGOLENS_ERR_ALLOC; }

    size_t prime_r = largest_prime_lt(capacity);
    size_t count = 0;
    for (size_t i = 0; i < op_count; ++i) {
        int key = ops[i].value;
        size_t h1 = norm_mod(key, capacity);
        size_t h2 = prime_r - norm_mod(key, prime_r);
        if (h2 == 0) h2 = 1;

        if (ops[i].kind == ALGOLENS_TH_OP_INSERT) {
            size_t first_tomb = capacity;
            int done = 0, dup = 0;
            for (size_t step = 0; step < capacity; ++step) {
                size_t idx = (h1 + (step * h2) % capacity) % capacity;
                if (status[idx] == SLOT_EMPTY) {
                    size_t target = (first_tomb < capacity) ? first_tomb : idx;
                    keys[target] = key;
                    status[target] = SLOT_OCCUPIED;
                    count++;
                    done = 1;
                    break;
                }
                if (status[idx] == SLOT_OCCUPIED && keys[idx] == key) { dup = 1; break; }
                if (status[idx] == SLOT_DELETED && first_tomb == capacity) first_tomb = idx;
            }
            if (!done && !dup && first_tomb < capacity) {
                keys[first_tomb] = key;
                status[first_tomb] = SLOT_OCCUPIED;
                count++;
                done = 1;
            }
            out->last_op_ok = done ? 1 : 0;
        } else if (ops[i].kind == ALGOLENS_TH_OP_SEARCH) {
            int found = 0;
            for (size_t step = 0; step < capacity; ++step) {
                size_t idx = (h1 + (step * h2) % capacity) % capacity;
                if (status[idx] == SLOT_EMPTY) break;
                if (status[idx] == SLOT_OCCUPIED && keys[idx] == key) { found = 1; break; }
            }
            out->found = found;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_TH_OP_DELETE) {
            int deleted = 0;
            for (size_t step = 0; step < capacity; ++step) {
                size_t idx = (h1 + (step * h2) % capacity) % capacity;
                if (status[idx] == SLOT_EMPTY) break;
                if (status[idx] == SLOT_OCCUPIED && keys[idx] == key) {
                    status[idx] = SLOT_DELETED;
                    count--;
                    deleted = 1;
                    break;
                }
            }
            out->last_op_ok = deleted;
        }
    }

    out->last_value = (int)count;
    free(keys);
    free(status);
    return ALGOLENS_OK;
}
