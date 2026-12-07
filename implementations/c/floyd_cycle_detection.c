#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

typedef struct FloydNode {
    int data;
    struct FloydNode *next;
} FloydNode;

algolens_status_t algolens_floyd_cycle_detection(
    const int *values, size_t len, int cycle_entry_index, algolens_ds_result_t *out) {
    if (!out || (len > 0 && !values)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    if (len == 0) return ALGOLENS_OK;
    if (cycle_entry_index >= (int)len) return ALGOLENS_ERR_INVALID_ARG;

    FloydNode **pool = (FloydNode **)calloc(len, sizeof(FloydNode *));
    if (!pool) return ALGOLENS_ERR_ALLOC;

    for (size_t i = 0; i < len; ++i) {
        pool[i] = (FloydNode *)malloc(sizeof(FloydNode));
        if (!pool[i]) {
            for (size_t j = 0; j < i; ++j) free(pool[j]);
            free(pool);
            return ALGOLENS_ERR_ALLOC;
        }
        pool[i]->data = values[i];
        pool[i]->next = NULL;
        if (i > 0) pool[i - 1]->next = pool[i];
    }
    if (cycle_entry_index >= 0) {
        pool[len - 1]->next = pool[cycle_entry_index];
    }

    FloydNode *head = pool[0];
    FloydNode *slow = head;
    FloydNode *fast = head;
    int met = 0;

    while (fast != NULL && fast->next != NULL) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            met = 1;
            break;
        }
    }

    if (met) {
        out->has_cycle = 1;
        FloydNode *entry = head;
        int entry_pos = 0;
        while (entry != slow) {
            entry = entry->next;
            slow = slow->next;
            entry_pos++;
        }
        out->cycle_entry = entry_pos;

        int cycle_len = 1;
        FloydNode *walker = entry->next;
        while (walker != entry) {
            walker = walker->next;
            cycle_len++;
        }
        out->cycle_length = cycle_len;
    }

    for (size_t i = 0; i < len; ++i) free(pool[i]);
    free(pool);
    return ALGOLENS_OK;
}
