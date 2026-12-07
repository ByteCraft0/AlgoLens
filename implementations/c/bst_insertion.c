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

static BstNode *bst_insert_node(BstNode *root, int key, int *ok, int *alloc_err) {
    if (!root) {
        BstNode *n = (BstNode *)calloc(1, sizeof(BstNode));
        if (!n) { *alloc_err = 1; *ok = 0; return NULL; }
        n->key = key;
        *ok = 1;
        return n;
    }
    BstNode *curr = root;
    BstNode *parent = NULL;
    while (curr) {
        parent = curr;
        if (key == curr->key) { *ok = 0; return root; }
        curr = (key < curr->key) ? curr->left : curr->right;
    }
    BstNode *n = (BstNode *)calloc(1, sizeof(BstNode));
    if (!n) { *alloc_err = 1; *ok = 0; return root; }
    n->key = key;
    if (key < parent->key) parent->left = n;
    else parent->right = n;
    *ok = 1;
    return root;
}

static size_t bst_count(const BstNode *root) {
    if (!root) return 0;
    return 1 + bst_count(root->left) + bst_count(root->right);
}

static void bst_inorder(const BstNode *root, int *buf, size_t *pos) {
    if (!root) return;
    bst_inorder(root->left, buf, pos);
    buf[(*pos)++] = root->key;
    bst_inorder(root->right, buf, pos);
}

algolens_status_t algolens_bst_insertion(
    const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    BstNode *root = NULL;
    int alloc_err = 0;
    for (size_t i = 0; i < initial_len; ++i) {
        int ok = 0;
        root = bst_insert_node(root, initial[i], &ok, &alloc_err);
        if (alloc_err) { bst_free(root); return ALGOLENS_ERR_ALLOC; }
    }
    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_TH_OP_INSERT) {
            int ok = 0;
            root = bst_insert_node(root, ops[i].value, &ok, &alloc_err);
            if (alloc_err) { bst_free(root); return ALGOLENS_ERR_ALLOC; }
            out->last_op_ok = ok;
            out->last_value = ops[i].value;
        }
    }

    size_t n = bst_count(root);
    if (n > 0) {
        out->values = (int *)malloc(n * sizeof(int));
        if (!out->values) { bst_free(root); return ALGOLENS_ERR_ALLOC; }
        size_t pos = 0;
        bst_inorder(root, out->values, &pos);
        out->len = pos;
    }
    bst_free(root);
    return ALGOLENS_OK;
}
