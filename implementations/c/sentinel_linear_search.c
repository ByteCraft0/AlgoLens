/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Sentinel Linear Search (Variant of Linear Search)
 * Temporarily places target as a sentinel at arr[n - 1] so the inner loop
 * does not need an i < n bounds check on each iteration, then restores arr[n - 1].
 * Note: Not read-only during scan; array contents are restored before returning.
 * Time: O(1) best, O(n) average/worst | Auxiliary Space: O(1)
 */
int sentinelLinearSearch(int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    int last = arr[n - 1];
    arr[n - 1] = target;

    int i = 0;
    while (arr[i] != target) {
        i++;
    }

    arr[n - 1] = last;
    if (i < n - 1 || arr[n - 1] == target) {
        return i;
    }
    return -1;
}

int main(void) {
    int arr[] = {24, 11, 45, 8, 37, 19, 52, 14};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 37;
    int idx = sentinelLinearSearch(arr, n, target);
    printf("Sentinel Linear Search target=%d -> index=%d (last=%d)\n", target, idx, arr[n - 1]);
    return 0;
}
