/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Pair with Target Sum (Opposite-Direction Two Pointers)
 * Requires a non-decreasing sorted array.
 * Checks sum = (long long)arr[left] + (long long)arr[right] without overflow.
 * Returns 1 if a valid pair is found (writing indices to outLeft/outRight), else 0.
 * Time: O(n) | Auxiliary Space: O(1)
 */
int pairWithTargetSum(const int arr[], int n, long long target, int *outLeft, int *outRight) {
    if (outLeft != NULL) *outLeft = -1;
    if (outRight != NULL) *outRight = -1;
    if (arr == NULL || n < 2) {
        return 0;
    }

    int left = 0;
    int right = n - 1;
    while (left < right) {
        long long sum = (long long)arr[left] + (long long)arr[right];
        if (sum == target) {
            if (outLeft != NULL) *outLeft = left;
            if (outRight != NULL) *outRight = right;
            return 1;
        }
        if (sum < target) {
            left++;
        } else {
            right--;
        }
    }
    return 0;
}

int main(void) {
    int arr[] = {-4, -1, 2, 5, 7, 11, 15};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int l = -1;
    int r = -1;
    int found = pairWithTargetSum(arr, n, 10LL, &l, &r);
    printf("Pair with Target Sum target=10 -> found=%d pair=(%d, %d)\n", found, l, r);
    return 0;
}
