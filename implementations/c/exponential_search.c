/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Exponential Search
 * Requires an ascending sorted array. Expands bound exponentially (1, 2, 4, 8, ...),
 * then executes bounded Binary Search within [bound/2 .. min(bound, n - 1)].
 * Time: O(1) best, O(log i) average, O(log n) worst | Auxiliary Space: O(1)
 */
int exponentialSearch(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    if (arr[0] == target) {
        return 0;
    }

    int bound = 1;
    while (bound < n && arr[bound] < target) {
        bound *= 2;
    }

    int low = bound / 2;
    int high = (bound < n) ? bound : (n - 1);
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
    int target = 34;
    int idx = exponentialSearch(arr, n, target);
    printf("Exponential Search target=%d -> index=%d\n", target, idx);
    return 0;
}
