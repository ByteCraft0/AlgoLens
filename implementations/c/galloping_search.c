/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Galloping Search (Variant of Exponential Search)
 * Performs exponential stride probing starting from a configurable hint position
 * (forward or backward depending on arr[hint] vs target), followed by bounded Binary Search.
 * Time: O(1) best, O(log d) where d = |idx - hint|, O(log n) worst | Space: O(1)
 */
int gallopingSearchWithHint(const int arr[], int n, int target, int startHint) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    int hint = startHint;
    if (hint < 0) hint = 0;
    if (hint >= n) hint = n - 1;

    if (arr[hint] == target) {
        return hint;
    }

    int low = 0;
    int high = n - 1;

    if (arr[hint] < target) {
        int prevOffset = 0;
        int offset = 1;
        while (hint + offset < n && arr[hint + offset] < target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = hint + prevOffset + 1;
        high = (hint + offset < n) ? (hint + offset) : (n - 1);
    } else {
        int prevOffset = 0;
        int offset = 1;
        while (hint - offset >= 0 && arr[hint - offset] > target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = (hint - offset >= 0) ? (hint - offset) : 0;
        high = hint - prevOffset - 1;
    }

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) {
            return mid;
        }
        if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return -1;
}

int gallopingSearch(const int arr[], int n, int target) {
    return gallopingSearchWithHint(arr, n, target, 0);
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 42;
    int idx = gallopingSearchWithHint(arr, n, target, 4);
    printf("Galloping Search (hint=4) target=%d -> index=%d\n", target, idx);
    return 0;
}
