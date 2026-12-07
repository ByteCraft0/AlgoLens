#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

typedef struct AvlNode {
    int key;
    int height;
    struct AvlNode *left;
    struct AvlNode *right;
} AvlNode;

static int avl_h(const AvlNode *n) { return n ? n->height : -1; }
static int max_i(int a, int b) { return a > b ? a : b; }
static void update_h(AvlNode *n) { n->height = 1 + max_i(avl_h(n->left), avl_h(n->right)); }
static int bf(const AvlNode *n) { return n ? (avl_h(n->left) - avl_h(n->right)) : 0; }

static AvlNode *rotate_right(AvlNode *y) {
    AvlNode *x = y->left;
    AvlNode *t2 = x->right;
    x->right = y;
    y->left = t2;
    update_h(y);
    update_h(x);
    return x;
}

static AvlNode *rotate_left(AvlNode *x) {
    AvlNode *y = x->right;
    AvlNode *t2 = y->left;
    y->left = x;
    x->right = t2;
    update_h(x);
    update_h(y);
    return y;
}

static AvlNode *rebalance(AvlNode *root) {
    update_h(root);
    int balance = bf(root);
    if (balance > 1 && bf(root->left) >= 0) return rotate_right(root);
    if (balance > 1 && bf(root->left) < 0) {
        root->left = rotate_left(root->left);
        return rotate_right(root);
    }
    if (balance < -1 && bf(root->right) <= 0) return rotate_left(root);
    if (balance < -1 && bf(root->right) > 0) {
        root->right = rotate_right(root->right);
        return rotate_left(root);
    }
    return root;
}

static AvlNode *avl_insert(AvlNode *root, int key, int *ok, int *alloc_err) {
    if (!root) {
        AvlNode *n = (AvlNode *)calloc(1, sizeof(AvlNode));
        if (!n) { *alloc_err = 1; *ok = 0; return NULL; }
        n->key = key; n->height = 0; *ok = 1; return n;
    }
    if (key < root->key) root->left = avl_insert(root->left, key, ok, alloc_err);
    else if (key > root->key) root->right = avl_insert(root->right, key, ok, alloc_err);
    else { *ok = 0; return root; }
    if (*alloc_err) return root;
    return rebalance(root);
}

static AvlNode *avl_delete(AvlNode *root, int key, int *deleted) {
    if (!root) return NULL;
    if (key < root->key) {
        root->left = avl_delete(root->left, key, deleted);
    } else if (key > root->key) {
        root->right = avl_delete(root->right, key, deleted);
    } else {
        *deleted = 1;
        if (!root->left || !root->right) {
            AvlNode *temp = root->left ? root->left : root->right;
            free(root);
            return temp;
        }
        AvlNode *succ = root->right;
        while (succ->left) succ = succ->left;
        root->key = succ->key;
        int dummy = 0;
        root->right = avl_delete(root->right, succ->key, &dummy);
    }
    return rebalance(root);
}

static void avl_free(AvlNode *root) {
    if (!root) return;
    avl_free(root->left);
    avl_free(root->right);
    free(root);
}

static size_t avl_count(const AvlNode *root) {
    return root ? (1 + avl_count(root->left) + avl_count(root->right)) : 0;
}

static void avl_inorder(const AvlNode *root, int *buf, size_t *pos) {
    if (!root) return;
    avl_inorder(root->left, buf, pos);
    buf[(*pos)++] = root->key;
    avl_inorder(root->right, buf, pos);
}

algolens_status_t algolens_avl_tree_deletion(
    const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    AvlNode *root = NULL;
    int alloc_err = 0;
    for (size_t i = 0; i < initial_len; ++i) {
        int ok = 0;
        root = avl_insert(root, initial[i], &ok, &alloc_err);
        if (alloc_err) { avl_free(root); return ALGOLENS_ERR_ALLOC; }
    }
    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_TH_OP_INSERT) {
            int ok = 0;
            root = avl_insert(root, ops[i].value, &ok, &alloc_err);
            if (alloc_err) { avl_free(root); return ALGOLENS_ERR_ALLOC; }
            out->last_op_ok = ok;
        } else if (ops[i].kind == ALGOLENS_TH_OP_DELETE) {
            int deleted = 0;
            root = avl_delete(root, ops[i].value, &deleted);
            out->last_op_ok = deleted;
        }
    }

    out->last_value = avl_h(root);
    size_t n = avl_count(root);
    if (n > 0) {
        out->values = (int *)malloc(n * sizeof(int));
        if (!out->values) { avl_free(root); return ALGOLENS_ERR_ALLOC; }
        size_t pos = 0;
        avl_inorder(root, out->values, &pos);
        out->len = pos;
    }
    avl_free(root);
    return ALGOLENS_OK;
}
