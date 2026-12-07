#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct SllRevNode {
    int data;
    struct SllRevNode *next;
} SllRevNode;

static void sll_rev_free(SllRevNode *head) {
    while (head != NULL) {
        SllRevNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_singly_linked_list_reversal(
    const int *initial, size_t initial_len, algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    SllRevNode *head = NULL;
    SllRevNode *tail = NULL;
    for (size_t i = 0; i < initial_len; ++i) {
        SllRevNode *p = (SllRevNode *)malloc(sizeof(SllRevNode));
        if (!p) { sll_rev_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->next = NULL;
        if (!head) head = p;
        else tail->next = p;
        tail = p;
    }

    SllRevNode *prev = NULL;
    SllRevNode *curr = head;
    tail = head;
    while (curr != NULL) {
        SllRevNode *next = curr->next;
        curr->next = prev;
        prev = curr;
        curr = next;
    }
    head = prev;
    (void)tail;

    if (initial_len > 0) {
        out->values = (int *)malloc(initial_len * sizeof(int));
        if (!out->values) { sll_rev_free(head); return ALGOLENS_ERR_ALLOC; }
        SllRevNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    sll_rev_free(head);
    return ALGOLENS_OK;
}
