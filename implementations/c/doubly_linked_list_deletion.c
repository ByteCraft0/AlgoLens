#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct DllDelNode {
    int data;
    struct DllDelNode *prev;
    struct DllDelNode *next;
} DllDelNode;

static void dll_del_free(DllDelNode *head) {
    while (head != NULL) {
        DllDelNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_doubly_linked_list_deletion(
    const int *initial, size_t initial_len,
    const algolens_ds_op_t *ops, size_t op_count,
    algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    DllDelNode *head = NULL;
    DllDelNode *tail = NULL;
    size_t size = 0;

    for (size_t i = 0; i < initial_len; ++i) {
        DllDelNode *p = (DllDelNode *)malloc(sizeof(DllDelNode));
        if (!p) { dll_del_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->prev = tail;
        p->next = NULL;
        if (!head) head = p;
        else tail->next = p;
        tail = p;
        size++;
    }

    for (size_t i = 0; i < op_count; ++i) {
        if (size == 0) { out->last_op_ok = 0; continue; }
        int pos = -1;
        if (ops[i].kind == ALGOLENS_DS_OP_DELETE_BEGINNING) pos = 0;
        else if (ops[i].kind == ALGOLENS_DS_OP_DELETE_END) pos = (int)size - 1;
        else if (ops[i].kind == ALGOLENS_DS_OP_DELETE_POSITION) pos = ops[i].position;
        else if (ops[i].kind == ALGOLENS_DS_OP_DELETE_VALUE) {
            DllDelNode *p = head;
            int idx = 0;
            while (p != NULL) {
                if (p->data == ops[i].value) { pos = idx; break; }
                p = p->next;
                idx++;
            }
        } else {
            continue;
        }

        if (pos < 0 || (size_t)pos >= size) { out->last_op_ok = 0; continue; }

        DllDelNode *temp = head;
        for (int k = 0; k < pos; ++k) temp = temp->next;

        if (temp->prev) temp->prev->next = temp->next;
        else head = temp->next;

        if (temp->next) temp->next->prev = temp->prev;
        else tail = temp->prev;

        out->last_value = temp->data;
        out->last_op_ok = 1;
        free(temp);
        size--;
    }

    if (size > 0) {
        out->values = (int *)malloc(size * sizeof(int));
        if (!out->values) { dll_del_free(head); return ALGOLENS_ERR_ALLOC; }
        DllDelNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    dll_del_free(head);
    return ALGOLENS_OK;
}
