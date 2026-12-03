/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Interpolation Search
 * Requires an ascending sorted array. Estimates probe position proportionally
 * to value distance between arr[low] and arr[high].
 * Guards against division by zero when arr[low] == arr[high].
 * Time: O(1) best, O(log log n) expected (uniform), O(n) worst | Space: O(1)
 */
int interpolationSearch(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    int low = 0;
    int high = n - 1;

    while (low <= high && target >= arr[low] && target <= arr[high]) {
        if (arr[low] == arr[high]) {
            if (arr[low] == target) {
                return low;
            }
            return -1;
        }

        double ratio = ((double)target - (double)arr[low]) / ((double)arr[high] - (double)arr[low]);
        int pos = low + (int)(ratio * (double)(high - low));
        if (pos < low) pos = low;
        if (pos > high) pos = high;

        if (arr[pos] == target) {
            return pos;
        }
        if (arr[pos] < target) {
            low = pos + 1;
        } else {
            high = pos - 1;
        }
    }
    return -1;
}

int main(void) {
    int arr[] = {10, 20, 30, 40, 50, 60, 70, 80, 90, 100};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 70;
    int idx = interpolationSearch(arr, n, target);
    printf("Interpolation Search target=%d -> index=%d\n", target, idx);
    return 0;
}
