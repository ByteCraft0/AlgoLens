/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Search in Rotated Sorted Array (Variant of Binary Search)
 * Identifies which half [low..mid] or [mid..high] is monotonically sorted.
 * Handles duplicates by shrinking ambiguous endpoints (arr[low] == arr[mid] == arr[high]).
 * Time: O(1) best, O(log n) average/distinct, O(n) worst with duplicates | Space: O(1)
 */
int rotatedArraySearch(const int arr[], int n, int target) {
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
        if (arr[low] == arr[mid] && arr[mid] == arr[high]) {
            low++;
            high--;
        } else if (arr[low] <= arr[mid]) {
            if (target >= arr[low] && target < arr[mid]) {
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        } else {
            if (target > arr[mid] && target <= arr[high]) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
    }
    return -1;
}

int main(void) {
    int arr[] = {34, 42, 56, 68, 81, 3, 9, 14, 21, 27};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 14;
    int idx = rotatedArraySearch(arr, n, target);
    printf("Rotated Array Search target=%d -> index=%d\n", target, idx);
    return 0;
}
