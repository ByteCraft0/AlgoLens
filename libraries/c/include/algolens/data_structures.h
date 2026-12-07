#ifndef ALGOLENS_DATA_STRUCTURES_H
#define ALGOLENS_DATA_STRUCTURES_H

#include "common.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum algolens_ds_op_kind {
    ALGOLENS_DS_OP_TRAVERSE = 1,
    ALGOLENS_DS_OP_TRAVERSE_BACKWARD = 2,
    ALGOLENS_DS_OP_INSERT_BEGINNING = 3,
    ALGOLENS_DS_OP_INSERT_END = 4,
    ALGOLENS_DS_OP_INSERT_POSITION = 5,
    ALGOLENS_DS_OP_DELETE_BEGINNING = 6,
    ALGOLENS_DS_OP_DELETE_END = 7,
    ALGOLENS_DS_OP_DELETE_POSITION = 8,
    ALGOLENS_DS_OP_DELETE_VALUE = 9,
    ALGOLENS_DS_OP_SEARCH = 10,
    ALGOLENS_DS_OP_REVERSE = 11,
    ALGOLENS_DS_OP_PUSH = 12,
    ALGOLENS_DS_OP_POP = 13,
    ALGOLENS_DS_OP_PEEK = 14,
    ALGOLENS_DS_OP_ENQUEUE = 15,
    ALGOLENS_DS_OP_DEQUEUE = 16,
    ALGOLENS_DS_OP_INSERT_FRONT = 17,
    ALGOLENS_DS_OP_INSERT_REAR = 18,
    ALGOLENS_DS_OP_DELETE_FRONT = 19,
    ALGOLENS_DS_OP_DELETE_REAR = 20,
    ALGOLENS_DS_OP_PEEK_FRONT = 21,
    ALGOLENS_DS_OP_PEEK_REAR = 22
} algolens_ds_op_kind_t;

typedef struct algolens_ds_op {
    algolens_ds_op_kind_t kind;
    int value;
    int position;
} algolens_ds_op_t;

typedef struct algolens_ds_result {
    int *values;
    size_t len;
    int last_value;
    int last_op_ok;
    int found;
    int position;
    int has_cycle;
    int cycle_entry;
    int cycle_length;
} algolens_ds_result_t;

void algolens_ds_result_free(algolens_ds_result_t *res);

/* A. Singly Linked Lists (6) */
algolens_status_t algolens_singly_linked_list_traversal(const int *initial, size_t initial_len, algolens_ds_result_t *out);
algolens_status_t algolens_singly_linked_list_insert_beginning(const int *initial, size_t initial_len, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_singly_linked_list_insert_end(const int *initial, size_t initial_len, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_singly_linked_list_insert_position(const int *initial, size_t initial_len, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_singly_linked_list_deletion(const int *initial, size_t initial_len, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_singly_linked_list_searching(const int *initial, size_t initial_len, int target, algolens_ds_result_t *out);

/* B. Doubly Linked Lists (4) */
algolens_status_t algolens_doubly_linked_list_insertion(const int *initial, size_t initial_len, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_doubly_linked_list_deletion(const int *initial, size_t initial_len, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_doubly_linked_list_traversal(const int *initial, size_t initial_len, int backward, algolens_ds_result_t *out);
algolens_status_t algolens_doubly_linked_list_reversal(const int *initial, size_t initial_len, algolens_ds_result_t *out);

/* C. Circular Linked Lists (3) */
algolens_status_t algolens_circular_linked_list_insertion(const int *initial, size_t initial_len, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_circular_linked_list_deletion(const int *initial, size_t initial_len, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_circular_linked_list_traversal(const int *initial, size_t initial_len, algolens_ds_result_t *out);

/* D. Stacks (4) */
algolens_status_t algolens_array_stack(size_t capacity, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_linked_stack(const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_balanced_parentheses(const char *expr, size_t len, int *out_valid);
algolens_status_t algolens_postfix_evaluation(const char *expr, size_t len, int *out_result);

/* E. Queues (4) */
algolens_status_t algolens_array_queue(size_t capacity, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_linked_queue(const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_circular_queue(size_t capacity, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_queue_using_stacks(const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);

/* F. Deques (2) */
algolens_status_t algolens_array_deque(size_t capacity, const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);
algolens_status_t algolens_linked_deque(const algolens_ds_op_t *ops, size_t op_count, algolens_ds_result_t *out);

/* G. Advanced Linked List Algorithms (2) */
algolens_status_t algolens_floyd_cycle_detection(const int *values, size_t len, int cycle_entry_index, algolens_ds_result_t *out);
algolens_status_t algolens_singly_linked_list_reversal(const int *initial, size_t initial_len, algolens_ds_result_t *out);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_DATA_STRUCTURES_H */
