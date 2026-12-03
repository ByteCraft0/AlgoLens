/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

/*
 * Recursive Binary Search (Variant of Binary Search)
 * Requires an ascending sorted array. Narrows [low..high] via recursive calls.
 * Time: O(1) best, O(log n) average/worst | Auxiliary Space: O(log n) call stack
 */
static int binarySearchRecursiveRange(const int arr[], int low, int high, int target) {
    if (low > high) {
        return -1;
    }
    int mid = low + (high - low) / 2;
    if (arr[mid] == target) {
        return mid;
    }
    if (arr[mid] < target) {
        return binarySearchRecursiveRange(arr, mid + 1, high, target);
    }
    return binarySearchRecursiveRange(arr, low, mid - 1, target);
}

int binarySearchRecursive(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    return binarySearchRecursiveRange(arr, 0, n - 1, target);
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 42;
    int idx = binarySearchRecursive(arr, n, target);
    printf("Recursive Binary Search target=%d -> index=%d\n", target, idx);
    return 0;
}
