#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

typedef struct PqItem {
    int value;
    int priority;
    size_t seq;
} PqItem;

static int pq_less(const PqItem *a, const PqItem *b) {
    if (a->priority != b->priority) return a->priority < b->priority;
    return a->seq < b->seq; /* Deterministic FIFO tie-breaking */
}

static void pq_sift_up(PqItem *arr, size_t idx) {
    while (idx > 0) {
        size_t parent = (idx - 1) / 2;
        if (pq_less(&arr[idx], &arr[parent])) {
            PqItem tmp = arr[idx]; arr[idx] = arr[parent]; arr[parent] = tmp;
            idx = parent;
        } else break;
    }
}

static void pq_sift_down(PqItem *arr, size_t n, size_t idx) {
    while (1) {
        size_t left = 2 * idx + 1;
        size_t right = 2 * idx + 2;
        size_t best = idx;
        if (left < n && pq_less(&arr[left], &arr[best])) best = left;
        if (right < n && pq_less(&arr[right], &arr[best])) best = right;
        if (best == idx) break;
        PqItem tmp = arr[idx]; arr[idx] = arr[best]; arr[best] = tmp;
        idx = best;
    }
}

algolens_status_t algolens_priority_queue(
    const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    size_t cap = op_count + 4;
    PqItem *heap = (PqItem *)malloc(cap * sizeof(PqItem));
    if (!heap) return ALGOLENS_ERR_ALLOC;

    size_t n = 0, seq = 1;
    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_TH_OP_INSERT) {
            heap[n].value = ops[i].value;
            heap[n].priority = ops[i].arg2;
            heap[n].seq = seq++;
            pq_sift_up(heap, n);
            n++;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_TH_OP_EXTRACT) {
            if (n == 0) { out->last_op_ok = 0; continue; }
            out->last_value = heap[0].value;
            heap[0] = heap[--n];
            if (n > 0) pq_sift_down(heap, n, 0);
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_TH_OP_PEEK) {
            if (n == 0) { out->last_op_ok = 0; continue; }
            out->last_value = heap[0].value;
            out->last_op_ok = 1;
        }
    }

    if (n > 0) {
        out->values = (int *)malloc(n * sizeof(int));
        if (!out->values) { free(heap); return ALGOLENS_ERR_ALLOC; }
        for (size_t i = 0; i < n; ++i) out->values[i] = heap[i].value;
        out->len = n;
    }
    free(heap);
    return ALGOLENS_OK;
}
