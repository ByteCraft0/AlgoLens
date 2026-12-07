#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct SllSearchNode {
    int data;
    struct SllSearchNode *next;
} SllSearchNode;

static void sll_search_free(SllSearchNode *head) {
    while (head != NULL) {
        SllSearchNode *next = head->next;
        free(head);
        head = next;
    }
}

algolens_status_t algolens_singly_linked_list_searching(
    const int *initial, size_t initial_len, int target, algolens_ds_result_t *out) {
    if (!out || (initial_len > 0 && !initial)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    SllSearchNode *head = NULL;
    SllSearchNode *tail = NULL;
    for (size_t i = 0; i < initial_len; ++i) {
        SllSearchNode *p = (SllSearchNode *)malloc(sizeof(SllSearchNode));
        if (!p) { sll_search_free(head); return ALGOLENS_ERR_ALLOC; }
        p->data = initial[i];
        p->next = NULL;
        if (!head) head = p;
        else tail->next = p;
        tail = p;
    }

    SllSearchNode *p = head;
    int idx = 0;
    while (p != NULL) {
        if (p->data == target) {
            out->found = 1;
            out->position = idx;
            out->last_value = target;
            break;
        }
        p = p->next;
        idx++;
    }

    sll_search_free(head);
    return ALGOLENS_OK;
}
