#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

typedef struct BstNode {
    int key;
    struct BstNode *left;
    struct BstNode *right;
} BstNode;

static void bst_free(BstNode *root) {
    if (!root) return;
    bst_free(root->left);
    bst_free(root->right);
    free(root);
}

static BstNode *bst_insert_node(BstNode *root, int key, int *alloc_err) {
    if (!root) {
        BstNode *n = (BstNode *)calloc(1, sizeof(BstNode));
        if (!n) { *alloc_err = 1; return NULL; }
        n->key = key; return n;
    }
    BstNode *curr = root, *parent = NULL;
    while (curr) {
        parent = curr;
        if (key == curr->key) return root;
        curr = (key < curr->key) ? curr->left : curr->right;
    }
    BstNode *n = (BstNode *)calloc(1, sizeof(BstNode));
    if (!n) { *alloc_err = 1; return root; }
    n->key = key;
    if (key < parent->key) parent->left = n; else parent->right = n;
    return root;
}

algolens_status_t algolens_bst_searching(
    const int *initial, size_t initial_len, int target, algolens_th_result_t *out) {
    if (!out || (initial_len > 0 && !initial)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    BstNode *root = NULL;
    int alloc_err = 0;
    for (size_t i = 0; i < initial_len; ++i) {
        root = bst_insert_node(root, initial[i], &alloc_err);
        if (alloc_err) { bst_free(root); return ALGOLENS_ERR_ALLOC; }
    }

    const BstNode *curr = root;
    while (curr) {
        if (target == curr->key) {
            out->found = 1;
            out->last_value = curr->key;
            break;
        }
        curr = (target < curr->key) ? curr->left : curr->right;
    }
    bst_free(root);
    return ALGOLENS_OK;
}
