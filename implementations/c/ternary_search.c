/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Ternary Search (Sorted Array Exact Target Lookup)
 * Requires an ascending sorted array. Evaluates two midpoints mid1 and mid2,
 * discarding two-thirds of the interval per iteration.
 * Note: Implements exact target lookup, not unimodal function optimization.
 * Time: O(1) best, O(log3 n) average/worst | Auxiliary Space: O(1)
 */
int ternarySearch(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    int low = 0;
    int high = n - 1;

    while (low <= high) {
        int third = (high - low) / 3;
        int mid1 = low + third;
        int mid2 = high - third;

        if (arr[mid1] == target) {
            return mid1;
        }
        if (arr[mid2] == target) {
            return mid2;
        }

        if (target < arr[mid1]) {
            high = mid1 - 1;
        } else if (target > arr[mid2]) {
            low = mid2 + 1;
        } else {
            low = mid1 + 1;
            high = mid2 - 1;
        }
    }
    return -1;
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 21;
    int idx = ternarySearch(arr, n, target);
    printf("Ternary Search target=%d -> index=%d\n", target, idx);
    return 0;
}
