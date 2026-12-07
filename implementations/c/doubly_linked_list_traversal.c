#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct DllTravNode {
    int data;
    struct DllTravNode *prev;
    struct DllTravNode *next;
} DllTravNode;

static void dll_trav_free(DllTravNode *head) {
    while (head != NULL) {
        DllTravNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_doubly_linked_list_traversal(
    const int *initial, size_t initial_len, int backward, algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    DllTravNode *head = NULL;
    DllTravNode *tail = NULL;
    for (size_t i = 0; i < initial_len; ++i) {
        DllTravNode *p = (DllTravNode *)malloc(sizeof(DllTravNode));
        if (!p) { dll_trav_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->prev = tail;
        p->next = NULL;
        if (!head) head = p;
        else tail->next = p;
        tail = p;
    }

    if (initial_len > 0) {
        out->values = (int *)malloc(initial_len * sizeof(int));
        if (!out->values) { dll_trav_free(head); return ALGOLENS_ERR_ALLOC; }
        size_t idx = 0;
        DllTravNode *p = backward ? tail : head;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = backward ? p->prev : p->next;
        }
        out->len = idx;
    }

    dll_trav_free(head);
    return ALGOLENS_OK;
}
