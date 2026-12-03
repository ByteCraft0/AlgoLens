/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Squares of a Sorted Array (Opposite-Direction Out-of-Place Build)
 * Input must be sorted ascending and bounded within [-10000000, 10000000]
 * so squared values stay exact inside 64-bit long long and 53-bit JS numbers.
 * Writes non-decreasing squares from right-to-left (index writePos = n - 1 down to 0).
 * Time: O(n) | Auxiliary Space: O(n)
 */
void sortedSquares(const int arr[], int n, long long out[]) {
    if (arr == NULL || out == NULL || n <= 0) {
        return;
    }

    int left = 0;
    int right = n - 1;
    int writePos = n - 1;

    while (left <= right) {
        long long leftVal = (long long)arr[left];
        long long rightVal = (long long)arr[right];
        long long leftSq = leftVal * leftVal;
        long long rightSq = rightVal * rightVal;

        if (leftSq > rightSq) {
            out[writePos--] = leftSq;
            left++;
        } else {
            out[writePos--] = rightSq;
            right--;
        }
    }
}

int main(void) {
    int arr[] = {-7, -3, 0, 2, 5, 11};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    long long out[6];
    sortedSquares(arr, n, out);
    printf("Squares of Sorted Array ->");
    for (int i = 0; i < n; i++) {
        printf(" %lld", out[i]);
    }
    printf("\n");
    return 0;
}
