/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <math.h>
#include <stdio.h>

/*
 * Jump Search
 * Requires an ascending sorted array. Jumps forward in fixed block steps
 * (default floor(sqrt(n))), then performs linear refinement inside the candidate block.
 * Time: O(1) best, O(sqrt(n)) average/worst | Auxiliary Space: O(1)
 */
int jumpSearchWithBlock(const int arr[], int n, int target, int blockSize) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    int step = blockSize;
    if (step < 1) {
        step = (int)sqrt((double)n);
        if (step < 1) {
            step = 1;
        }
    }

    int prev = 0;
    int jumpEnd = (step < n) ? step : n;
    while (arr[jumpEnd - 1] < target) {
        prev = step;
        step += (blockSize >= 1) ? blockSize : ((int)sqrt((double)n) >= 1 ? (int)sqrt((double)n) : 1);
        if (prev >= n) {
            return -1;
        }
        jumpEnd = (step < n) ? step : n;
    }

    int limit = (step < n) ? step : n;
    for (int i = prev; i < limit; i++) {
        if (arr[i] == target) {
            return i;
        }
        if (arr[i] > target) {
            return -1;
        }
    }
    return -1;
}

int jumpSearch(const int arr[], int n, int target) {
    int blockSize = (n > 0) ? (int)sqrt((double)n) : 1;
    if (blockSize < 1) {
        blockSize = 1;
    }
    return jumpSearchWithBlock(arr, n, target, blockSize);
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 56;
    int idx = jumpSearch(arr, n, target);
    printf("Jump Search target=%d -> index=%d\n", target, idx);
    return 0;
}
