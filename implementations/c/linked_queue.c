#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct LQueueNode {
    int data;
    struct LQueueNode *next;
} LQueueNode;

static void lqueue_free(LQueueNode *front) {
    while (front != NULL) {
        LQueueNode *next = front->next;
        free(front);
        front = next;
    }
}

algolens_status_t algolens_linked_queue(
    const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out) {
    if (!out || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    LQueueNode *front = NULL;
    LQueueNode *rear = NULL;
    size_t size = 0;

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_DS_OP_ENQUEUE) {
            LQueueNode *node = (LQueueNode *)malloc(sizeof(LQueueNode));
            if (!node) { lqueue_free(front); return ALGOLENS_ERR_ALLOC; }
            node->data = ops[i].value;
            node->next = NULL;
            if (!front) { front = node; rear = node; }
            else { rear->next = node; rear = node; }
            size++;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_DS_OP_DEQUEUE) {
            if (!front) { out->last_op_ok = 0; continue; }
            LQueueNode *temp = front;
            out->last_value = temp->data;
            front = front->next;
            if (!front) rear = NULL;
            free(temp);
            size--;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_DS_OP_PEEK) {
            if (!front) { out->last_op_ok = 0; continue; }
            out->last_value = front->data;
            out->last_op_ok = 1;
        }
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { lqueue_free(front); return ALGOLENS_ERR_ALLOC; }
        LQueueNode *p = front;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    lqueue_free(front);
    return ALGOLENS_OK;
}
