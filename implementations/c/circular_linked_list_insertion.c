#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct CllInsNode {
    int data;
    struct CllInsNode *next;
} CllInsNode;

static void cll_ins_free(CllInsNode *head, size_t count) {
    CllInsNode *p = head;
    for (size_t i = 0; i < count && p != NULL; ++i) {
        CllInsNode *next = p->next;
        free(p);
        p = next;
    }
}

algolens_status_t algolens_circular_linked_list_insertion(
    const int *initial, size_t initial_len,
    const algolens_ds_op_t *ops, size_t op_count,
    algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    CllInsNode *head = NULL;
    CllInsNode *tail = NULL;
    size_t size = 0;

    for (size_t i = 0; i < initial_len; ++i) {
        CllInsNode *p = (CllInsNode *)malloc(sizeof(CllInsNode));
        if (!p) { cll_ins_free(head, size); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        if (!head) {
            head = p;
            tail = p;
            p->next = p;
        } else {
            tail->next = p;
            tail = p;
            tail->next = head;
        }
        size++;
    }

    for (size_t i = 0; i < op_count; ++i) {
        int pos = ops[i].position;
        if (ops[i].kind == ALGOLENS_DS_OP_INSERT_BEGINNING) pos = 0;
        else if (ops[i].kind == ALGOLENS_DS_OP_INSERT_END) pos = (int)size;
        else if (ops[i].kind != ALGOLENS_DS_OP_INSERT_POSITION) continue;

        if (pos < 0 || (size_t)pos > size) { out->last_op_ok = 0; continue; }

        CllInsNode *temp = (CllInsNode *)malloc(sizeof(CllInsNode));
        if (!temp) { cll_ins_free(head, size); return ALGOLENS_ERR_ALLOC; }
        temp->data = ops[i].value;

        if (size == 0) {
            head = temp;
            tail = temp;
            temp->next = temp;
        } else if (pos == 0) {
            temp->next = head;
            head = temp;
            tail->next = head;
        } else if ((size_t)pos == size) {
            tail->next = temp;
            tail = temp;
            tail->next = head;
        } else {
            CllInsNode *prev = head;
            for (int k = 0; k < pos - 1; ++k) prev = prev->next;
            temp->next = prev->next;
            prev->next = temp;
        }
        size++;
        out->last_value = ops[i].value;
        out->last_op_ok = 1;
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { cll_ins_free(head, size); return ALGOLENS_ERR_ALLOC; }
        CllInsNode *p = head;
        size_t idx = 0;
        do {
            out->values[idx++] = p->data;
            p = p->next;
        } while (p != head && idx < size);
        out->len = idx;
    }

    cll_ins_free(head, size);
    return ALGOLENS_OK;
}
