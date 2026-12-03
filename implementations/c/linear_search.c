/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Linear Search
 * Scans elements sequentially from index 0 to n - 1 on sorted or unsorted arrays.
 * Returns the first matching index, or -1 if target is absent.
 * Time: O(1) best, O(n) average/worst | Auxiliary Space: O(1)
 */
int linearSearch(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    for (int i = 0; i < n; i++) {
        if (arr[i] == target) {
            return i;
        }
    }
    return -1;
}

int main(void) {
    int arr[] = {24, 11, 45, 8, 37, 19, 52, 14};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 37;
    int idx = linearSearch(arr, n, target);
    printf("Linear Search target=%d -> index=%d\n", target, idx);
    return 0;
}
