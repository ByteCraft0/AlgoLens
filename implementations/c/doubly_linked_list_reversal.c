#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct DllRevNode {
    int data;
    struct DllRevNode *prev;
    struct DllRevNode *next;
} DllRevNode;

static void dll_rev_free(DllRevNode *head) {
    while (head != NULL) {
        DllRevNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_doubly_linked_list_reversal(
    const int *initial, size_t initial_len, algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    DllRevNode *head = NULL;
    DllRevNode *tail = NULL;
    for (size_t i = 0; i < initial_len; ++i) {
        DllRevNode *p = (DllRevNode *)malloc(sizeof(DllRevNode));
        if (!p) { dll_rev_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->prev = tail;
        p->next = NULL;
        if (!head) head = p;
        else tail->next = p;
        tail = p;
    }

    DllRevNode *curr = head;
    while (curr != NULL) {
        DllRevNode *temp = curr->next;
        curr->next = curr->prev;
        curr->prev = temp;
        curr = temp;
    }
    DllRevNode *old_head = head;
    head = tail;
    tail = old_head;

    if (initial_len > 0) {
        out->values = (int *)malloc(initial_len * sizeof(int));
        if (!out->values) { dll_rev_free(head); return ALGOLENS_ERR_ALLOC; }
        DllRevNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    dll_rev_free(head);
    return ALGOLENS_OK;
}
