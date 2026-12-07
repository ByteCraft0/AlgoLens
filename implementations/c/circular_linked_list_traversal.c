#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct CllTravNode {
    int data;
    struct CllTravNode *next;
} CllTravNode;

static void cll_trav_free(CllTravNode *head, size_t count) {
    CllTravNode *p = head;
    for (size_t i = 0; i < count && p != NULL; ++i) {
        CllTravNode *next = p->next;
        free(p);
        p = next;
    }
}

algolens_status_t algolens_circular_linked_list_traversal(
    const int *initial, size_t initial_len, algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    CllTravNode *head = NULL;
    CllTravNode *tail = NULL;
    for (size_t i = 0; i < initial_len; ++i) {
        CllTravNode *p = (CllTravNode *)malloc(sizeof(CllTravNode));
        if (!p) { cll_trav_free(head, i); return ALGOLENS_ERR_ALLOC; }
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
    }

    if (initial_len > 0) {
        out->values = (int *)malloc(initial_len * sizeof(int));
        if (!out->values) { cll_trav_free(head, initial_len); return ALGOLENS_ERR_ALLOC; }
        CllTravNode *p = head;
        size_t idx = 0;
        do {
            out->values[idx++] = p->data;
            p = p->next;
        } while (p != head && idx < initial_len);
        out->len = idx;
    }

    cll_trav_free(head, initial_len);
    return ALGOLENS_OK;
}
