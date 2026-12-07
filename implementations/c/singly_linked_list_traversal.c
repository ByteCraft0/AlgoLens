#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct SllTravNode {
    int data;
    struct SllTravNode *next;
} SllTravNode;

static void sll_trav_free(SllTravNode *head) {
    while (head != NULL) {
        SllTravNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_singly_linked_list_traversal(const int *initial, size_t initial_len, algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    SllTravNode *head = NULL;
    SllTravNode *tail = NULL;
    for (size_t i = 0; i < initial_len; ++i) {
        SllTravNode *node = (SllTravNode *)malloc(sizeof(SllTravNode));
        if (!node) {
            sll_trav_free(head);
            return ALGOLENS_ERR_ALLOC;
        }
        node->data = initial[i];
        node->next = NULL;
        if (!head) head = node;
        else tail->next = node;
        tail = node;
    }

    if (initial_len > 0) {
        out->values = (int *)malloc(initial_len * sizeof(int));
        if (!out->values) {
            sll_trav_free(head);
            return ALGOLENS_ERR_ALLOC;
        }
        SllTravNode *p = head;
        size_t idx = 0;
        while (p != NULL) {
            out->values[idx++] = p->data;
            p = p->next;
        }
        out->len = idx;
    }

    sll_trav_free(head);
    return ALGOLENS_OK;
}
