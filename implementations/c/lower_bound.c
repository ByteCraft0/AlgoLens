/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Lower Bound (Variant of Binary Search)
 * Requires an ascending sorted array. Uses half-open interval [low, high)
 * to return the smallest index i in [0..n] such that arr[i] >= target.
 * Returns n when all elements are strictly less than target (and 0 when n == 0).
 * Time: O(log n) | Auxiliary Space: O(1)
 */
int lowerBound(const int arr[], int n, int target) {
    if (n <= 0) {
        return 0;
    }
    int low = 0;
    int high = n;

    while (low < high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    return low;
}

int main(void) {
    int arr[] = {2, 5, 5, 5, 8, 12, 12, 18, 25};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 5;
    int idx = lowerBound(arr, n, target);
    printf("Lower Bound target=%d -> insertionIndex=%d\n", target, idx);
    return 0;
}
