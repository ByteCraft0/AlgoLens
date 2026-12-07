#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct SllEndNode {
    int data;
    struct SllEndNode *next;
} SllEndNode;

static void sll_end_free(SllEndNode *head) {
    while (head != NULL) {
        SllEndNode *next = head->next;
        free(head);
        head = next;
    }
}

/* Uses a maintained tail pointer for O(1) end insertion. */
algolens_status_t algolens_singly_linked_list_insert_end(
    const int *initial, size_t initial_len,
    const algolens_ds_op_t *ops, size_t op_count,
    algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    SllEndNode *head = NULL;
    SllEndNode *tail = NULL;
    size_t size = 0;

    for (size_t i = 0; i < initial_len; ++i) {
        SllEndNode *p = (SllEndNode *)malloc(sizeof(SllEndNode));
        if (!p) { sll_end_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->next = NULL;
        if (!head) head = p;
        else tail->next = p;
        tail = p;
        size++;
    }

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_DS_OP_INSERT_END) {
            SllEndNode *temp = (SllEndNode *)malloc(sizeof(SllEndNode));
            if (!temp) { sll_end_free(head); return ALGOLENS_ERR_ALLOC; }
            temp->data = ops[i].value;
            temp->next = NULL;
            if (!head) {
                head = temp;
                tail = temp;
            } else {
                tail->next = temp;
                tail = temp;
            }
            size++;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        }
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { sll_end_free(head); return ALGOLENS_ERR_ALLOC; }
        SllEndNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    sll_end_free(head);
    return ALGOLENS_OK;
}
