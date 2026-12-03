/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Iterative Binary Search
 * Requires an ascending sorted array. Uses overflow-safe midpoint calculation.
 * Returns a matching index, or -1 if target is absent.
 * Time: O(1) best, O(log n) average/worst | Auxiliary Space: O(1)
 */
int binarySearchIterative(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    int low = 0;
    int high = n - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) {
            return mid;
        }
        if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return -1;
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 42;
    int idx = binarySearchIterative(arr, n, target);
    printf("Iterative Binary Search target=%d -> index=%d\n", target, idx);
    return 0;
}
