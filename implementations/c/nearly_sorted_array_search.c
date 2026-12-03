/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Search in Nearly Sorted Array (Variant of Binary Search)
 * Every element may be displaced by at most 1 position from its sorted index.
 * Probes mid, mid - 1, and mid + 1 within bounds, then steps by 2 when discarding.
 * Time: O(1) best, O(log n) average/worst | Auxiliary Space: O(1)
 */
int nearlySortedArraySearch(const int arr[], int n, int target) {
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
        if (mid - 1 >= low && arr[mid - 1] == target) {
            return mid - 1;
        }
        if (mid + 1 <= high && arr[mid + 1] == target) {
            return mid + 1;
        }

        if (arr[mid] > target) {
            high = mid - 2;
        } else {
            low = mid + 2;
        }
    }
    return -1;
}

int main(void) {
    int arr[] = {10, 3, 40, 20, 50, 80, 70};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 40;
    int idx = nearlySortedArraySearch(arr, n, target);
    printf("Nearly Sorted Array Search target=%d -> index=%d\n", target, idx);
    return 0;
}
