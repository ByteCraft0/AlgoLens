#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

static void sift_up_max(int *arr, size_t idx) {
    while (idx > 0) {
        size_t parent = (idx - 1) / 2;
        if (arr[idx] > arr[parent]) {
            int tmp = arr[idx]; arr[idx] = arr[parent]; arr[parent] = tmp;
            idx = parent;
        } else break;
    }
}

static void sift_down_max(int *arr, size_t n, size_t idx) {
    while (1) {
        size_t left = 2 * idx + 1;
        size_t right = 2 * idx + 2;
        size_t best = idx;
        if (left < n && arr[left] > arr[best]) best = left;
        if (right < n && arr[right] > arr[best]) best = right;
        if (best == idx) break;
        int tmp = arr[idx]; arr[idx] = arr[best]; arr[best] = tmp;
        idx = best;
    }
}

algolens_status_t algolens_max_heap(
    const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    size_t cap = initial_len + op_count + 4;
    int *heap = (int *)malloc(cap * sizeof(int));
    if (!heap) return ALGOLENS_ERR_ALLOC;

    size_t n = initial_len;
    if (n > 0) memcpy(heap, initial, n * sizeof(int));
    for (size_t i = n / 2; i > 0; --i) sift_down_max(heap, n, i - 1);

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_TH_OP_INSERT) {
            heap[n++] = ops[i].value;
            sift_up_max(heap, n - 1);
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_TH_OP_EXTRACT) {
            if (n == 0) { out->last_op_ok = 0; continue; }
            out->last_value = heap[0];
            heap[0] = heap[--n];
            if (n > 0) sift_down_max(heap, n, 0);
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_TH_OP_PEEK) {
            if (n == 0) { out->last_op_ok = 0; continue; }
            out->last_value = heap[0];
            out->last_op_ok = 1;
        }
    }

    if (n > 0) {
        out->values = (int *)malloc(n * sizeof(int));
        if (!out->values) { free(heap); return ALGOLENS_ERR_ALLOC; }
        memcpy(out->values, heap, n * sizeof(int));
        out->len = n;
    }
    free(heap);
    return ALGOLENS_OK;
}
