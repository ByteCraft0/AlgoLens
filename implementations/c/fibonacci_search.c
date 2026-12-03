/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Fibonacci Search
 * Requires an ascending sorted array. Uses consecutive Fibonacci numbers to divide
 * the search space using addition and subtraction without division operators.
 * Time: O(1) best, O(log n) average/worst | Auxiliary Space: O(1)
 */
int fibonacciSearch(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }

    int fibM2 = 0;
    int fibM1 = 1;
    int fibM = fibM2 + fibM1;

    while (fibM < n) {
        fibM2 = fibM1;
        fibM1 = fibM;
        fibM = fibM2 + fibM1;
    }

    int offset = -1;
    while (fibM > 1) {
        int candidate = offset + fibM2;
        int i = (candidate < n - 1) ? candidate : (n - 1);

        if (arr[i] < target) {
            fibM = fibM1;
            fibM1 = fibM2;
            fibM2 = fibM - fibM1;
            offset = i;
        } else if (arr[i] > target) {
            fibM = fibM2;
            fibM1 = fibM1 - fibM2;
            fibM2 = fibM - fibM1;
        } else {
            return i;
        }
    }

    if (fibM1 > 0 && offset + 1 < n && arr[offset + 1] == target) {
        return offset + 1;
    }
    return -1;
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 68;
    int idx = fibonacciSearch(arr, n, target);
    printf("Fibonacci Search target=%d -> index=%d\n", target, idx);
    return 0;
}
