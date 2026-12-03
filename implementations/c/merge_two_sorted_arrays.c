/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Merge Two Sorted Arrays (Parallel Two Pointers)
 * Merges non-decreasing sorted arrays a[0..nA-1] and b[0..nB-1] into out[0..nA+nB-1].
 * Preserves relative order of equal elements from a before b (stable merge).
 * Returns total written length (nA + nB).
 * Time: O(nA + nB) | Auxiliary Space: O(nA + nB)
 */
int mergeTwoSortedArrays(const int a[], int nA, const int b[], int nB, int out[]) {
    if (out == NULL || nA < 0 || nB < 0) {
        return 0;
    }
    int i = 0;
    int j = 0;
    int k = 0;

    while (i < nA && j < nB) {
        if (a[i] <= b[j]) {
            out[k++] = a[i++];
        } else {
            out[k++] = b[j++];
        }
    }
    while (i < nA) {
        out[k++] = a[i++];
    }
    while (j < nB) {
        out[k++] = b[j++];
    }
    return k;
}

int main(void) {
    int a[] = {1, 4, 7, 10};
    int b[] = {2, 4, 8, 12, 15};
    int nA = (int)(sizeof(a) / sizeof(a[0]));
    int nB = (int)(sizeof(b) / sizeof(b[0]));
    int out[9];
    int k = mergeTwoSortedArrays(a, nA, b, nB, out);
    printf("Merge Two Sorted Arrays -> len=%d out:", k);
    for (int idx = 0; idx < k; idx++) {
        printf(" %d", out[idx]);
    }
    printf("\n");
    return 0;
}
