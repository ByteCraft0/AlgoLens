#include "../../libraries/c/include/algolens/trees_hashing.h"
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
                if (!left) {
                    for (size_t i = 0; i < *node_count; ++i) free(pool[i]);
                    free(pool); free(queue); *node_count = 0; return NULL;
                }
                left->key = tokens[idx];
                p->left = left;
                pool[(*node_count)++] = left;
                queue[tail++] = left;
            }
            idx++;
        }
        if (idx < len) {
            if (!is_null || !is_null[idx]) {
                BtNode *right = (BtNode *)calloc(1, sizeof(BtNode));
                if (!right) {
                    for (size_t i = 0; i < *node_count; ++i) free(pool[i]);
                    free(pool); free(queue); *node_count = 0; return NULL;
                }
                right->key = tokens[idx];
                p->right = right;
                pool[(*node_count)++] = right;
                queue[tail++] = right;
            }
            idx++;
        }
    }
    free(queue);
    *all_nodes = pool;
    return root;
}

static void preorder_dfs(const BtNode *root, int *buf, size_t *pos) {
    if (!root) return;
    buf[(*pos)++] = root->key;          /* Visit root */
    preorder_dfs(root->left, buf, pos); /* Traverse left subtree */
    preorder_dfs(root->right, buf, pos);/* Traverse right subtree */
}

algolens_status_t algolens_binary_tree_preorder(
    const int *tokens, const unsigned char *is_null, size_t len, algolens_th_result_t *out) {
    if (!out || (len > 0 && !tokens)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;
    if (len == 0) return ALGOLENS_OK;

    BtNode **pool = NULL;
    size_t count = 0;
    BtNode *root = build_tree(tokens, is_null, len, &pool, &count);
    if (!root && is_null && is_null[0]) return ALGOLENS_OK;
    if (!root) return ALGOLENS_ERR_ALLOC;

    out->values = (int *)malloc(count * sizeof(int));
    if (!out->values) {
        for (size_t i = 0; i < count; ++i) free(pool[i]);
        free(pool);
        return ALGOLENS_ERR_ALLOC;
    }
    size_t pos = 0;
    preorder_dfs(root, out->values, &pos);
    out->len = pos;

    for (size_t i = 0; i < count; ++i) free(pool[i]);
    free(pool);
    return ALGOLENS_OK;
}
