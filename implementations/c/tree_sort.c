/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>
#include <stdlib.h>

typedef struct BstNode {
    int value;
    struct BstNode *left;
    struct BstNode *right;
} BstNode;

static BstNode *createNode(int value) {
    BstNode *node = (BstNode *)malloc(sizeof(BstNode));
    if (node != NULL) {
        node->value = value;
        node->left = NULL;
        node->right = NULL;
    }
    return node;
}

/* Iterative BST insertion avoids stack overflow on degenerate sorted inputs; duplicates go right to keep inorder stable */
static BstNode *insertNode(BstNode *root, int value, int *allocOk) {
    BstNode *fresh = createNode(value);
    if (fresh == NULL) {
        *allocOk = 0;
        return root;
    }
    if (root == NULL) {
        return fresh;
    }

    BstNode *curr = root;
    while (1) {
        if (value < curr->value) {
            if (curr->left == NULL) {
                curr->left = fresh;
                break;
            }
            curr = curr->left;
        } else {
            if (curr->right == NULL) {
                curr->right = fresh;
                break;
            }
            curr = curr->right;
        }
    }
    return root;
}

static void inorderTraverse(const BstNode *node, int arr[], int *writeIdx) {
    if (node == NULL) {
        return;
    }
    inorderTraverse(node->left, arr, writeIdx);
    arr[(*writeIdx)++] = node->value;
    inorderTraverse(node->right, arr, writeIdx);
}

static void freeTree(BstNode *node) {
    if (node == NULL) {
        return;
    }
    freeTree(node->left);
    freeTree(node->right);
    free(node);
}

/* Unbalanced Binary Search Tree Sort: O(n log n) average, O(n^2) worst-case skewed tree */
int treeSort(int arr[], int n) {
    if (n <= 1) {
        return 0;
    }

    BstNode *root = NULL;
    int allocOk = 1;
    for (int i = 0; i < n; i++) {
        root = insertNode(root, arr[i], &allocOk);
        if (!allocOk) {
            freeTree(root);
            return -1;
        }
    }

    int writeIdx = 0;
    inorderTraverse(root, arr, &writeIdx);
    freeTree(root);
    return 0;
}

static void printArray(const int arr[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d%s", arr[i], (i + 1 < n) ? " " : "");
    }
    printf("\n");
}

int main(void) {
    int arr[] = {38, 27, 43, 3, 9, 82, 10};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));

    printf("Original array: ");
    printArray(arr, n);

    if (treeSort(arr, n) != 0) {
        fprintf(stderr, "Tree Sort failed: allocation error.\n");
        return 1;
    }

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
