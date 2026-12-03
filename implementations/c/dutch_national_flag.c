/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Dutch National Flag / Sort Colors (Three-Way Partitioning)
 * Requires all elements strictly inside {0, 1, 2}.
 * Maintains regions: [0..low-1] == 0, [low..mid-1] == 1, [mid..high] unclassified, [high+1..n-1] == 2.
 * Returns 1 if input domain is valid and partitioned, 0 if invalid value encountered.
 * Time: O(n) single pass | Auxiliary Space: O(1)
 */
int dutchNationalFlag(int arr[], int n) {
    if (arr == NULL || n < 0) {
        return 0;
    }
    for (int i = 0; i < n; i++) {
        if (arr[i] < 0 || arr[i] > 2) {
            return 0;
        }
    }

    int low = 0;
    int mid = 0;
    int high = n - 1;

    while (mid <= high) {
        if (arr[mid] == 0) {
            int tmp = arr[low];
            arr[low] = arr[mid];
            arr[mid] = tmp;
            low++;
            mid++;
        } else if (arr[mid] == 1) {
            mid++;
        } else {
            int tmp = arr[mid];
            arr[mid] = arr[high];
            arr[high] = tmp;
            high--;
        }
    }
    return 1;
}

int main(void) {
    int arr[] = {2, 0, 2, 1, 1, 0, 2, 1, 0};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int ok = dutchNationalFlag(arr, n);
    printf("Dutch National Flag valid=%d ->", ok);
    for (int i = 0; i < n; i++) {
        printf(" %d", arr[i]);
    }
    printf("\n");
    return 0;
}
