#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

typedef enum RbColor { RB_RED = 0, RB_BLACK = 1 } RbColor;

typedef struct RbNode {
    int key;
    RbColor color;
    struct RbNode *left;
    struct RbNode *right;
    struct RbNode *parent;
} RbNode;

static void rb_rotate_left(RbNode **root, RbNode *x) {
    RbNode *y = x->right;
    x->right = y->left;
    if (y->left) y->left->parent = x;
    y->parent = x->parent;
    if (!x->parent) *root = y;
    else if (x == x->parent->left) x->parent->left = y;
    else x->parent->right = y;
    y->left = x;
    x->parent = y;
}

static void rb_rotate_right(RbNode **root, RbNode *y) {
    RbNode *x = y->left;
    y->left = x->right;
    if (x->right) x->right->parent = y;
    x->parent = y->parent;
    if (!y->parent) *root = x;
    else if (y == y->parent->left) y->parent->left = x;
    else y->parent->right = x;
    x->right = y;
    y->parent = x;
}

static void rb_fixup(RbNode **root, RbNode *z) {
    while (z != *root && z->parent->color == RB_RED) {
        RbNode *p = z->parent;
        RbNode *g = p->parent;
        if (p == g->left) {
            RbNode *u = g->right;
            if (u && u->color == RB_RED) {
                p->color = RB_BLACK;
                u->color = RB_BLACK;
                g->color = RB_RED;
                z = g;
            } else {
                if (z == p->right) {
                    z = p;
                    rb_rotate_left(root, z);
                    p = z->parent;
                }
                p->color = RB_BLACK;
                g->color = RB_RED;
                rb_rotate_right(root, g);
            }
        } else {
            RbNode *u = g->left;
            if (u && u->color == RB_RED) {
                p->color = RB_BLACK;
                u->color = RB_BLACK;
                g->color = RB_RED;
                z = g;
            } else {
                if (z == p->left) {
                    z = p;
                    rb_rotate_right(root, z);
                    p = z->parent;
                }
                p->color = RB_BLACK;
                g->color = RB_RED;
                rb_rotate_left(root, g);
            }
        }
    }
    (*root)->color = RB_BLACK;
}

static int rb_insert(RbNode **root, int key, int *alloc_err) {
    RbNode *curr = *root;
    RbNode *parent = NULL;
    while (curr) {
        parent = curr;
        if (key == curr->key) return 0;
        curr = (key < curr->key) ? curr->left : curr->right;
    }
    RbNode *z = (RbNode *)calloc(1, sizeof(RbNode));
    if (!z) { *alloc_err = 1; return 0; }
    z->key = key;
    z->color = RB_RED;
    z->parent = parent;
    if (!parent) *root = z;
    else if (key < parent->key) parent->left = z;
    else parent->right = z;
    rb_fixup(root, z);
    return 1;
}

static void rb_free(RbNode *root) {
    if (!root) return;
    rb_free(root->left);
    rb_free(root->right);
    free(root);
}

static size_t rb_count(const RbNode *root) {
    return root ? (1 + rb_count(root->left) + rb_count(root->right)) : 0;
}

static void rb_inorder(const RbNode *root, int *buf, size_t *pos) {
    if (!root) return;
    rb_inorder(root->left, buf, pos);
    buf[(*pos)++] = root->key;
    rb_inorder(root->right, buf, pos);
}

algolens_status_t algolens_red_black_tree_insertion(
    const int *initial, size_t initial_len, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (initial_len > 0 && !initial) || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    RbNode *root = NULL;
    int alloc_err = 0;
    for (size_t i = 0; i < initial_len; ++i) {
        rb_insert(&root, initial[i], &alloc_err);
        if (alloc_err) { rb_free(root); return ALGOLENS_ERR_ALLOC; }
    }
    for (size_t i = 0; i < op_count; ++i) {
        if (ops[i].kind == ALGOLENS_TH_OP_INSERT) {
            int ok = rb_insert(&root, ops[i].value, &alloc_err);
            if (alloc_err) { rb_free(root); return ALGOLENS_ERR_ALLOC; }
            out->last_op_ok = ok;
        }
    }

    size_t n = rb_count(root);
    if (n > 0) {
        out->values = (int *)malloc(n * sizeof(int));
        if (!out->values) { rb_free(root); return ALGOLENS_ERR_ALLOC; }
        size_t pos = 0;
        rb_inorder(root, out->values, &pos);
        out->len = pos;
    }
    rb_free(root);
    return ALGOLENS_OK;
}
