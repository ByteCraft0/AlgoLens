/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * First Occurrence Search (Variant of Binary Search)
 * Requires an ascending sorted array. When arr[mid] == target, records mid as a
 * candidate and continues searching leftward (high = mid - 1) to find the smallest match index.
 * Time: O(log n) | Auxiliary Space: O(1)
 */
int firstOccurrenceSearch(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    int low = 0;
    int high = n - 1;
    int candidate = -1;

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) {
            candidate = mid;
            high = mid - 1;
        } else if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return candidate;
}

int main(void) {
    int arr[] = {2, 5, 5, 5, 8, 12, 12, 18, 25};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 5;
    int idx = firstOccurrenceSearch(arr, n, target);
    printf("First Occurrence Search target=%d -> index=%d\n", target, idx);
    return 0;
}
