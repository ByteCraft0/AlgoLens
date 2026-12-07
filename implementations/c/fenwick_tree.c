#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

static void bit_add(int64_t *bit, size_t n, size_t idx0, int64_t delta) {
    size_t i = idx0 + 1; /* Convert 0-based public index to 1-based internal index */
    while (i <= n) {
        bit[i] += delta;
        i += i & (~i + 1); /* i += (i & -i) in unsigned arithmetic */
    }
}

static int64_t bit_prefix(const int64_t *bit, size_t idx0) {
    int64_t sum = 0;
    size_t i = idx0 + 1;
    while (i > 0) {
        sum += bit[i];
        i -= i & (~i + 1);
    }
    return sum;
}

algolens_status_t algolens_fenwick_tree(
    const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;
    if (initial_len == 0) {
        out->last_op_ok = (op_count == 0) ? 1 : 0;
        return ALGOLENS_OK;
    }

    int64_t *bit = (int64_t *)calloc(initial_len + 1, sizeof(int64_t));
    if (!bit) return ALGOLENS_ERR_ALLOC;
    for (size_t i = 0; i < initial_len; ++i) {
        bit_add(bit, initial_len, i, (int64_t)initial[i]);
    }

    int *query_results = op_count > 0 ? (int *)malloc(op_count * sizeof(int)) : NULL;
    if (op_count > 0 && !query_results) { free(bit); return ALGOLENS_ERR_ALLOC; }
    size_t q_count = 0;

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_TH_OP_PREFIX_QUERY) {
            int idx = ops[i].value;
            if (idx < 0 || (size_t)idx >= initial_len) { out->last_op_ok = 0; continue; }
            int64_t s = bit_prefix(bit, (size_t)idx);
            out->sum_value = s;
            out->last_value = (int)s;
            out->last_op_ok = 1;
            query_results[q_count++] = (int)s;
        } else if (ops[i].kind == ALGOLENS_TH_OP_RANGE_QUERY) {
            int l = ops[i].value, r = ops[i].arg2;
            if (l < 0 || r < l || (size_t)r >= initial_len) { out->last_op_ok = 0; continue; }
            int64_t s = bit_prefix(bit, (size_t)r) - (l > 0 ? bit_prefix(bit, (size_t)(l - 1)) : 0);
            out->sum_value = s;
            out->last_value = (int)s;
            out->last_op_ok = 1;
            query_results[q_count++] = (int)s;
        } else if (ops[i].kind == ALGOLENS_TH_OP_POINT_UPDATE) {
            int idx = ops[i].value, delta = ops[i].arg2;
            if (idx < 0 || (size_t)idx >= initial_len) { out->last_op_ok = 0; continue; }
            bit_add(bit, initial_len, (size_t)idx, (int64_t)delta);
            out->last_op_ok = 1;
        }
    }

    if (q_count > 0) {
        out->values = (int *)malloc(q_count * sizeof(int));
        if (!out->values) { free(query_results); free(bit); return ALGOLENS_ERR_ALLOC; }
        memcpy(out->values, query_results, q_count * sizeof(int));
        out->len = q_count;
    }
    free(query_results);
    free(bit);
    return ALGOLENS_OK;
}
