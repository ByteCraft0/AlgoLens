#ifndef ALGOLENS_TREES_HASHING_H
#define ALGOLENS_TREES_HASHING_H

#include "common.h"
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef enum algolens_th_op_kind {
    ALGOLENS_TH_OP_INSERT = 1,
    ALGOLENS_TH_OP_DELETE = 2,
    ALGOLENS_TH_OP_SEARCH = 3,
    ALGOLENS_TH_OP_EXTRACT = 4,
    ALGOLENS_TH_OP_PEEK = 5,
    ALGOLENS_TH_OP_RANGE_QUERY = 6,
    ALGOLENS_TH_OP_POINT_UPDATE = 7,
    ALGOLENS_TH_OP_PREFIX_QUERY = 8
} algolens_th_op_kind_t;

typedef struct algolens_th_op {
    algolens_th_op_kind_t kind;
    int value;
    int arg2;
} algolens_th_op_t;

typedef struct algolens_th_result {
    int *values;
    size_t len;
    int last_value;
    int last_op_ok;
    int found;
    int64_t sum_value;
    char **words;
    size_t word_count;
} algolens_th_result_t;

void algolens_th_result_free(algolens_th_result_t *res);

/* A. Binary Trees (6) */
algolens_status_t algolens_binary_tree_preorder(const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out);
algolens_status_t algolens_binary_tree_inorder(const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out);
algolens_status_t algolens_binary_tree_postorder(const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out);
algolens_status_t algolens_binary_tree_level_order(const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out);
algolens_status_t algolens_binary_tree_height(const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out);
algolens_status_t algolens_binary_tree_diameter(const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out);

/* B. Binary Search Trees (4) */
algolens_status_t algolens_bst_insertion(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_bst_deletion(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_bst_searching(const int *initial, size_t initial_len, int target, algolens_th_result_t *out);
algolens_status_t algolens_bst_validation(const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out);

/* C. AVL Trees (2) */
algolens_status_t algolens_avl_tree_insertion(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_avl_tree_deletion(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);

/* D. Red-Black Trees (1) */
algolens_status_t algolens_red_black_tree_insertion(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);

/* E. Heaps (3) */
algolens_status_t algolens_min_heap(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_max_heap(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_priority_queue(const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);

/* F. Tries (3) */
algolens_status_t algolens_trie_insertion(const char *const *words, size_t word_count, algolens_th_result_t *out);
algolens_status_t algolens_trie_searching(const char *const *words, size_t word_count, const char *query, algolens_th_result_t *out);
algolens_status_t algolens_trie_prefix_matching(const char *const *words, size_t word_count, const char *prefix, algolens_th_result_t *out);

/* G. Advanced Trees (2) */
algolens_status_t algolens_segment_tree(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_fenwick_tree(const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);

/* H. Hashing (4) */
algolens_status_t algolens_hash_separate_chaining(size_t capacity, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_hash_linear_probing(size_t capacity, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_hash_quadratic_probing(size_t capacity, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);
algolens_status_t algolens_hash_double_hashing(size_t capacity, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_TREES_HASHING_H */
