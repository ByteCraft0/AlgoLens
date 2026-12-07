#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct CllDelNode {
    int data;
    struct CllDelNode *next;
} CllDelNode;

static void cll_del_free(CllDelNode *head, size_t count) {
    CllDelNode *p = head;
    for (size_t i = 0; i < count && p != NULL; ++i) {
        CllDelNode *next = p->next;
        free(p);
        p = next;
    }
}

algolens_status_t algolens_circular_linked_list_deletion(
    const int *initial, size_t initial_len,
    const algolens_ds_op_t *ops, size_t op_count,
    algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    CllDelNode *head = NULL;
    CllDelNode *tail = NULL;
    size_t size = 0;

    for (size_t i = 0; i < initial_len; ++i) {
        CllDelNode *p = (CllDelNode *)malloc(sizeof(CllDelNode));
        if (!p) { cll_del_free(head, size); return ALGOLENS_ERR_ALLOC; }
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
        if (size == 0) { out->last_op_ok = 0; continue; }
        int pos = -1;
        if (ops[i].kind == ALGOLENS_DS_OP_DELETE_BEGINNING) pos = 0;
        else if (ops[i].kind == ALGOLENS_DS_OP_DELETE_END) pos = (int)size - 1;
        else if (ops[i].kind == ALGOLENS_DS_OP_DELETE_POSITION) pos = ops[i].position;
        else continue;

        if (pos < 0 || (size_t)pos >= size) { out->last_op_ok = 0; continue; }

        CllDelNode *temp = NULL;
        if (size == 1) {
            temp = head;
            head = NULL;
            tail = NULL;
        } else if (pos == 0) {
            temp = head;
            head = head->next;
            tail->next = head;
        } else {
            CllDelNode *prev = head;
            for (int k = 0; k < pos - 1; ++k) prev = prev->next;
            temp = prev->next;
            prev->next = temp->next;
            if (temp == tail) tail = prev;
        }
        out->last_value = temp->data;
        out->last_op_ok = 1;
        free(temp);
        size--;
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { cll_del_free(head, size); return ALGOLENS_ERR_ALLOC; }
        CllDelNode *p = head;
        size_t idx = 0;
        do {
            out->values[idx++] = p->data;
            p = p->next;
        } while (p != head && idx < size);
        out->len = idx;
    }

    cll_del_free(head, size);
    return ALGOLENS_OK;
}
