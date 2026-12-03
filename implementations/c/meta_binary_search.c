/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Meta Binary Search (One-Sided Binary Search, Variant of Binary Search)
 * Constructs the candidate array index bit-by-bit from most significant bit
 * down to bit 0 using bitwise OR / addition without low/high division.
 * Time: O(log n) | Auxiliary Space: O(1)
 */
int metaBinarySearch(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }

    int lg = 0;
    int temp = n - 1;
    while (temp > 0) {
        lg++;
        temp >>= 1;
    }
    if (lg == 0) {
        lg = 1;
    }

    int pos = 0;
    for (int bit = lg - 1; bit >= 0; bit--) {
        if (arr[pos] == target) {
            return pos;
        }
        int newPos = pos | (1 << bit);
        if (newPos < n && arr[newPos] <= target) {
            pos = newPos;
        }
    }

    return (arr[pos] == target) ? pos : -1;
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 81;
    int idx = metaBinarySearch(arr, n, target);
    printf("Meta Binary Search target=%d -> index=%d\n", target, idx);
    return 0;
}
