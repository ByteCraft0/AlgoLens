#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

static void seg_build(int64_t *tree, const int *arr, size_t node, size_t l, size_t r) {
    if (l == r) {
        tree[node] = (int64_t)arr[l];
        return;
    }
    size_t mid = l + (r - l) / 2;
    seg_build(tree, arr, node * 2, l, mid);
    seg_build(tree, arr, node * 2 + 1, mid + 1, r);
    tree[node] = tree[node * 2] + tree[node * 2 + 1];
}

static void seg_update(int64_t *tree, size_t node, size_t l, size_t r, size_t idx, int val) {
    if (l == r) {
        tree[node] = (int64_t)val;
        return;
    }
    size_t mid = l + (r - l) / 2;
    if (idx <= mid) seg_update(tree, node * 2, l, mid, idx, val);
    else seg_update(tree, node * 2 + 1, mid + 1, r, idx, val);
    tree[node] = tree[node * 2] + tree[node * 2 + 1];
}

static int64_t seg_query(const int64_t *tree, size_t node, size_t l, size_t r, size_t ql, size_t qr) {
    if (qr < l || r < ql) return 0;
    if (ql <= l && r <= qr) return tree[node];
    size_t mid = l + (r - l) / 2;
    return seg_query(tree, node * 2, l, mid, ql, qr) +
           seg_query(tree, node * 2 + 1, mid + 1, r, ql, qr);
}

algolens_status_t algolens_segment_tree(
    const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;
    if (initial_len == 0) {
        out->last_op_ok = (op_count == 0) ? 1 : 0;
        return ALGOLENS_OK;
    }

    int64_t *tree = (int64_t *)calloc(4 * initial_len, sizeof(int64_t));
    if (!tree) return ALGOLENS_ERR_ALLOC;
    seg_build(tree, initial, 1, 0, initial_len - 1);

    int *query_results = op_count > 0 ? (int *)malloc(op_count * sizeof(int)) : NULL;
    if (op_count > 0 && !query_results) { free(tree); return ALGOLENS_ERR_ALLOC; }
    size_t q_count = 0;

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_TH_OP_RANGE_QUERY) {
            int l = ops[i].value, r = ops[i].arg2;
            if (l < 0 || r < l || (size_t)r >= initial_len) { out->last_op_ok = 0; continue; }
            int64_t s = seg_query(tree, 1, 0, initial_len - 1, (size_t)l, (size_t)r);
            out->sum_value = s;
            out->last_value = (int)s;
            out->last_op_ok = 1;
            query_results[q_count++] = (int)s;
        } else if (ops[i].kind == ALGOLENS_TH_OP_POINT_UPDATE) {
            int idx = ops[i].value, val = ops[i].arg2;
            if (idx < 0 || (size_t)idx >= initial_len) { out->last_op_ok = 0; continue; }
            seg_update(tree, 1, 0, initial_len - 1, (size_t)idx, val);
            out->last_op_ok = 1;
        }
    }

    if (q_count > 0) {
        out->values = (int *)malloc(q_count * sizeof(int));
        if (!out->values) { free(query_results); free(tree); return ALGOLENS_ERR_ALLOC; }
        memcpy(out->values, query_results, q_count * sizeof(int));
        out->len = q_count;
    }
    free(query_results);
    free(tree);
    return ALGOLENS_OK;
}
