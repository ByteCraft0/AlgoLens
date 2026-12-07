#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct SllBegNode {
    int data;
    struct SllBegNode *next;
} SllBegNode;

static void sll_beg_free(SllBegNode *head) {
    while (head != NULL) {
        SllBegNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_singly_linked_list_insert_beginning(
    const int *initial, size_t initial_len,
    const algolens_ds_op_t *ops, size_t op_count,
    algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    SllBegNode *head = NULL;
    SllBegNode *tail = NULL;
    size_t size = 0;

    for (size_t i = 0; i < initial_len; ++i) {
        SllBegNode *p = (SllBegNode *)malloc(sizeof(SllBegNode));
        if (!p) { sll_beg_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->next = NULL;
        if (!head) head = p;
        else tail->next = p;
        tail = p;
        size++;
    }

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_DS_OP_INSERT_BEGINNING) {
            SllBegNode *temp = (SllBegNode *)malloc(sizeof(SllBegNode));
            if (!temp) { sll_beg_free(head); return ALGOLENS_ERR_ALLOC; }
            temp->data = ops[i].value;
            temp->next = head;
            head = temp;
            if (!tail) tail = temp;
            size++;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        }
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { sll_beg_free(head); return ALGOLENS_ERR_ALLOC; }
        SllBegNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    sll_beg_free(head);
    return ALGOLENS_OK;
}
