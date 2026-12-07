#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct SllPosNode {
    int data;
    struct SllPosNode *next;
} SllPosNode;

static void sll_pos_free(SllPosNode *head) {
    while (head != NULL) {
        SllPosNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_singly_linked_list_insert_position(
    const int *initial, size_t initial_len,
    const algolens_ds_op_t *ops, size_t op_count,
    algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    SllPosNode *head = NULL;
    SllPosNode *tail = NULL;
    size_t size = 0;

    for (size_t i = 0; i < initial_len; ++i) {
        SllPosNode *p = (SllPosNode *)malloc(sizeof(SllPosNode));
        if (!p) { sll_pos_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->next = NULL;
        if (!head) head = p;
        else tail->next = p;
        tail = p;
        size++;
    }

    for (size_t i = 0; i < op_count; ++i) {
        int pos = ops[i].position;
        if (ops[i].kind == ALGOLENS_DS_OP_INSERT_BEGINNING) pos = 0;
        else if (ops[i].kind == ALGOLENS_DS_OP_INSERT_END) pos = (int)size;
        else if (ops[i].kind != ALGOLENS_DS_OP_INSERT_POSITION) continue;

        if (pos < 0 || (size_t)pos > size) {
            out->last_op_ok = 0;
            continue;
        }

        SllPosNode *temp = (SllPosNode *)malloc(sizeof(SllPosNode));
        if (!temp) { sll_pos_free(head); return ALGOLENS_ERR_ALLOC; }
        temp->data = ops[i].value;
        temp->next = NULL;

        if (pos == 0) {
            temp->next = head;
            head = temp;
            if (!tail) tail = temp;
        } else {
            SllPosNode *prev = head;
            for (int k = 0; k < pos - 1; ++k) prev = prev->next;
            temp->next = prev->next;
            prev->next = temp;
            if (temp->next == NULL) tail = temp;
        }
        size++;
        out->last_value = ops[i].value;
        out->last_op_ok = 1;
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { sll_pos_free(head); return ALGOLENS_ERR_ALLOC; }
        SllPosNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    sll_pos_free(head);
    return ALGOLENS_OK;
}
