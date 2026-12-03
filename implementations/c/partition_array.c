/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Partition Array Around Pivot Threshold (Write-Boundary Two Pointers)
 * Reorders elements in-place so arr[0..boundary-1] < pivot and arr[boundary..n-1] >= pivot.
 * Returns the partition boundary index (in [0..n]).
 * Time: O(n) | Auxiliary Space: O(1)
 */
int partitionArray(int arr[], int n, int pivot) {
    if (arr == NULL || n <= 0) {
        return 0;
    }

    int boundary = 0;
    for (int scan = 0; scan < n; scan++) {
        if (arr[scan] < pivot) {
            if (boundary != scan) {
                int tmp = arr[boundary];
                arr[boundary] = arr[scan];
                arr[scan] = tmp;
            }
            boundary++;
        }
    }
    return boundary;
}

int main(void) {
    int arr[] = {9, 3, 7, 1, 8, 2, 5, 4};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int boundary = partitionArray(arr, n, 5);
    printf("Partition Array pivot=5 -> boundary=%d arr:", boundary);
    for (int i = 0; i < n; i++) {
        printf(" %d", arr[i]);
    }
    printf("\n");
    return 0;
}
