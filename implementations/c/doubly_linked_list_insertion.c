#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct DllInsNode {
    int data;
    struct DllInsNode *prev;
    struct DllInsNode *next;
} DllInsNode;

static void dll_ins_free(DllInsNode *head) {
    while (head != NULL) {
        DllInsNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_doubly_linked_list_insertion(
    const int *initial, size_t initial_len,
    const algolens_ds_op_t *ops, size_t op_count,
    algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    DllInsNode *head = NULL;
    DllInsNode *tail = NULL;
    size_t size = 0;

    for (size_t i = 0; i < initial_len; ++i) {
        DllInsNode *p = (DllInsNode *)malloc(sizeof(DllInsNode));
        if (!p) { dll_ins_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->prev = tail;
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
        DllInsNode *temp = (DllInsNode *)malloc(sizeof(DllInsNode));
        if (!temp) { dll_ins_free(head); return ALGOLENS_ERR_ALLOC; }
        temp->data = ops[i].value;
        temp->prev = NULL;
        temp->next = NULL;

        if (size == 0) {
            head = temp;
            tail = temp;
        } else if (pos == 0) {
            temp->next = head;
            head->prev = temp;
            head = temp;
        } else if ((size_t)pos == size) {
            temp->prev = tail;
            tail->next = temp;
            tail = temp;
        } else {
            DllInsNode *p = head;
            for (int k = 0; k < pos - 1; ++k) p = p->next;
            DllInsNode *q = p->next;
            temp->prev = p;
            temp->next = q;
            p->next = temp;
            q->prev = temp;
        }
        size++;
        out->last_value = ops[i].value;
        out->last_op_ok = 1;
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { dll_ins_free(head); return ALGOLENS_ERR_ALLOC; }
        DllInsNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    dll_ins_free(head);
    return ALGOLENS_OK;
}
