#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

typedef struct BtNode {
    int key;
    struct BtNode *left;
    struct BtNode *right;
} BtNode;

static BtNode *build_tree(const int *tokens, const unsigned char *is_null, size_t len, BtNode ***all_nodes, size_t *node_count) {
    *all_nodes = NULL;
    *node_count = 0;
    if (len == 0 || (is_null && is_null[0])) return NULL;
    BtNode **pool = (BtNode **)calloc(len, sizeof(BtNode *));
    BtNode **queue = (BtNode **)calloc(len, sizeof(BtNode *));
    if (!pool || !queue) { free(pool); free(queue); return NULL; }

    BtNode *root = (BtNode *)calloc(1, sizeof(BtNode));
    if (!root) { free(pool); free(queue); return NULL; }
    root->key = tokens[0];
    pool[(*node_count)++] = root;

    size_t head = 0, tail = 0, idx = 1;
    queue[tail++] = root;
    while (head < tail && idx < len) {
        BtNode *p = queue[head++];
        if (idx < len) {
            if (!is_null || !is_null[idx]) {
                BtNode *left = (BtNode *)calloc(1, sizeof(BtNode));
                if (!left) { for (size_t i = 0; i < *node_count; ++i) free(pool[i]); free(pool); free(queue); *node_count = 0; return NULL; }
                left->key = tokens[idx]; p->left = left; pool[(*node_count)++] = left; queue[tail++] = left;
            }
            idx++;
        }
        if (idx < len) {
            if (!is_null || !is_null[idx]) {
                BtNode *right = (BtNode *)calloc(1, sizeof(BtNode));
                if (!right) { for (size_t i = 0; i < *node_count; ++i) free(pool[i]); free(pool); free(queue); *node_count = 0; return NULL; }
                right->key = tokens[idx]; p->right = right; pool[(*node_count)++] = right; queue[tail++] = right;
            }
            idx++;
        }
    }
    free(queue);
    *all_nodes = pool;
    return root;
}

static int validate_bounds(const BtNode *node, int64_t min_val, int64_t max_val) {
    if (!node) return 1;
    int64_t v = (int64_t)node->key;
    if (v <= min_val || v >= max_val) return 0;
    return validate_bounds(node->left, min_val, v) && validate_bounds(node->right, v, max_val);
}

algolens_status_t algolens_bst_validation(
    const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out) {
    if (!out || (len > 0 && !tokens)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;
    if (len == 0 || (is_null && is_null[0])) {
        out->found = 1;
        return ALGOLENS_OK;
    }

    BtNode **pool = NULL;
    size_t count = 0;
    BtNode *root = build_tree(tokens, is_null, len, &pool, &count);
    if (!root) return ALGOLENS_ERR_ALLOC;

    out->found = validate_bounds(root, (int64_t)INT32_MIN - 1, (int64_t)INT32_MAX + 1);

    for (size_t i = 0; i < count; ++i) free(pool[i]);
    free(pool);
    return ALGOLENS_OK;
}
