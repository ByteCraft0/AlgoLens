#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct LStackNode {
    int data;
    struct LStackNode *next;
} LStackNode;

static void lstack_free(LStackNode *top) {
    while (top != NULL) {
        LStackNode *next = top->next;
        free(top);
        top = next;
    }
}

algolens_status_t algolens_linked_stack(
    const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out) {
    if (!out || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    LStackNode *top = NULL;
    size_t size = 0;

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_DS_OP_PUSH) {
            LStackNode *node = (LStackNode *)malloc(sizeof(LStackNode));
            if (!node) { lstack_free(top); return ALGOLENS_ERR_ALLOC; }
            node->data = ops[i].value;
            node->next = top;
            top = node;
            size++;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_DS_OP_POP) {
            if (!top) { out->last_op_ok = 0; continue; }
            LStackNode *temp = top;
            out->last_value = temp->data;
            top = top->next;
            free(temp);
            size--;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_DS_OP_PEEK) {
            if (!top) { out->last_op_ok = 0; continue; }
            out->last_value = top->data;
            out->last_op_ok = 1;
        }
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { lstack_free(top); return ALGOLENS_ERR_ALLOC; }
        LStackNode *p = top;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    lstack_free(top);
    return ALGOLENS_OK;
}
