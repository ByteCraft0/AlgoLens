#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct LDequeNode {
    int data;
    struct LDequeNode *prev;
    struct LDequeNode *next;
} LDequeNode;

static void ldeque_free(LDequeNode *head) {
    while (head != NULL) {
        LDequeNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_linked_deque(
    const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out) {
    if (!out || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    LDequeNode *head = NULL;
    LDequeNode *tail = NULL;
    size_t size = 0;

    for (size_t i = 0; i < op_count; ++i) {
        algolens_ds_op_kind_t k = ops[i].kind;
        if (k == ALGOLENS_DS_OP_INSERT_FRONT || k == ALGOLENS_DS_OP_INSERT_REAR) {
            LDequeNode *node = (LDequeNode *)malloc(sizeof(LDequeNode));
            if (!node) { ldeque_free(head); return ALGOLENS_ERR_ALLOC; }
            node->data = ops[i].value;
            node->prev = NULL;
            node->next = NULL;
            if (size == 0) { head = node; tail = node; }
            else if (k == ALGOLENS_DS_OP_INSERT_FRONT) {
                node->next = head;
                head->prev = node;
                head = node;
            } else {
                node->prev = tail;
                tail->next = node;
                tail = node;
            }
            size++;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        } else if (k == ALGOLENS_DS_OP_DELETE_FRONT || k == ALGOLENS_DS_OP_DELETE_REAR) {
            if (size == 0) { out->last_op_ok = 0; continue; }
            int is_front = (k == ALGOLENS_DS_OP_DELETE_FRONT);
            LDequeNode *target = is_front ? head : tail;
            out->last_value = target->data;
            if (size == 1) {
                head = NULL;
                tail = NULL;
            } else if (is_front) {
                head = head->next;
                head->prev = NULL;
            } else {
                tail = tail->prev;
                tail->next = NULL;
            }
            free(target);
            size--;
            out->last_op_ok = 1;
        } else if (k == ALGOLENS_DS_OP_PEEK_FRONT || k == ALGOLENS_DS_OP_PEEK_REAR) {
            if (size == 0) { out->last_op_ok = 0; continue; }
            out->last_value = (k == ALGOLENS_DS_OP_PEEK_FRONT) ? head->data : tail->data;
            out->last_op_ok = 1;
        }
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { ldeque_free(head); return ALGOLENS_ERR_ALLOC; }
        LDequeNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    ldeque_free(head);
    return ALGOLENS_OK;
}
