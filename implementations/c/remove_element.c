/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Remove Element (Read / Write Boundary Compaction)
 * Copies all elements not equal to targetVal into arr[0 .. write - 1].
 * Preserves relative order of retained elements and returns logical length k = write.
 * Time: O(n) | Auxiliary Space: O(1)
 */
int removeElement(int arr[], int n, int targetVal) {
    if (arr == NULL || n <= 0) {
        return 0;
    }
    int write = 0;
    for (int read = 0; read < n; read++) {
        if (arr[read] != targetVal) {
            arr[write] = arr[read];
            write++;
        }
    }
    return write;
}

int main(void) {
    int arr[] = {3, 2, 2, 3, 4, 3, 7};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int k = removeElement(arr, n, 3);
    printf("Remove Element val=3 -> k=%d prefix:", k);
    for (int i = 0; i < k; i++) {
        printf(" %d", arr[i]);
    }
    printf("\n");
    return 0;
}
