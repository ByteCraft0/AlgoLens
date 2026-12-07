#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

algolens_status_t algolens_queue_using_stacks(
    const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out) {
    if (!out || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->position = -1;
    out->cycle_entry = -1;
    out->last_op_ok = 1;

    size_t cap = op_count > 0 ? op_count : 1;
    int *in_stack = (int *)malloc(cap * sizeof(int));
    int *out_stack = (int *)malloc(cap * sizeof(int));
    if (!in_stack || !out_stack) {
        free(in_stack);
        free(out_stack);
        return ALGOLENS_ERR_ALLOC;
    }
    size_t in_top = 0;
    size_t out_top = 0;

    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_DS_OP_ENQUEUE) {
            in_stack[in_top++] = ops[i].value;
            out->last_value = ops[i].value;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_DS_OP_DEQUEUE || ops[i].kind == ALGOLENS_DS_OP_PEEK) {
            if (in_top == 0 && out_top == 0) { out->last_op_ok = 0; continue; }
            if (out_top == 0) {
                while (in_top > 0) {
                    out_stack[out_top++] = in_stack[--in_top];
                }
            }
            if (ops[i].kind == ALGOLENS_DS_OP_PEEK) {
                out->last_value = out_stack[out_top - 1];
            } else {
                out->last_value = out_stack[--out_top];
            }
            out->last_op_ok = 1;
        }
    }

    size_t total = in_top + out_top;
    if (total > 0) {
        out->values = (int *)malloc(total * sizeof(int));
        if (!out->values) { free(in_stack); free(out_stack); return ALGOLENS_ERR_ALLOC; }
        size_t idx = 0;
        for (size_t k = out_top; k > 0; --k) out->values[idx++] = out_stack[k - 1];
        for (size_t k = 0; k < in_top; ++k) out->values[idx++] = in_stack[k];
        out->len = idx;
    }

    free(in_stack);
    free(out_stack);
    return ALGOLENS_OK;
}
