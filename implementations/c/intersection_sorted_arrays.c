/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Intersection of Sorted Arrays (Parallel Two Pointers, Multiset Semantics)
 * Computes sorted multiset intersection: an equal value matching in a[i] and b[j]
 * is emitted once for that matched pair and both pointers advance.
 * Returns written intersection length k.
 * Time: O(nA + nB) | Auxiliary Space: O(min(nA, nB))
 */
int intersectionSortedArrays(const int a[], int nA, const int b[], int nB, int out[]) {
    if (out == NULL || nA <= 0 || nB <= 0 || a == NULL || b == NULL) {
        return 0;
    }
    int i = 0;
    int j = 0;
    int k = 0;

    while (i < nA && j < nB) {
        if (a[i] < b[j]) {
            i++;
        } else if (a[i] > b[j]) {
            j++;
        } else {
            out[k++] = a[i];
            i++;
            j++;
        }
    }
    return k;
}

int main(void) {
    int a[] = {1, 2, 2, 4, 6, 9};
    int b[] = {2, 2, 3, 4, 8, 9};
    int nA = (int)(sizeof(a) / sizeof(a[0]));
    int nB = (int)(sizeof(b) / sizeof(b[0]));
    int out[6];
    int k = intersectionSortedArrays(a, nA, b, nB, out);
    printf("Intersection of Sorted Arrays -> len=%d out:", k);
    for (int idx = 0; idx < k; idx++) {
        printf(" %d", out[idx]);
    }
    printf("\n");
    return 0;
}
