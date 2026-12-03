/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Remove Duplicates from Sorted Array (Slow / Fast Compaction)
 * Compacts unique elements into arr[0 .. k - 1] preserving relative order.
 * Returns the logical compacted length k.
 * Time: O(n) | Auxiliary Space: O(1)
 */
int removeDuplicatesSortedArray(int arr[], int n) {
    if (arr == NULL || n <= 0) {
        return 0;
    }
    int slow = 0;
    for (int fast = 1; fast < n; fast++) {
        if (arr[fast] != arr[slow]) {
            slow++;
            arr[slow] = arr[fast];
        }
    }
    return slow + 1;
}

int main(void) {
    int arr[] = {1, 1, 2, 2, 2, 5, 8, 8, 9};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int k = removeDuplicatesSortedArray(arr, n);
    printf("Remove Duplicates -> k=%d prefix:", k);
    for (int i = 0; i < k; i++) {
        printf(" %d", arr[i]);
    }
    printf("\n");
    return 0;
}
