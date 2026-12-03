/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Reverse Array (Opposite-Direction In-Place Swap)
 * Swaps arr[left] and arr[right] symmetrically inward until left >= right.
 * Time: O(n) | Auxiliary Space: O(1)
 */
void reverseArray(int arr[], int n) {
    if (arr == NULL || n <= 1) {
        return;
    }
    int left = 0;
    int right = n - 1;
    while (left < right) {
        int tmp = arr[left];
        arr[left] = arr[right];
        arr[right] = tmp;
        left++;
        right--;
    }
}

int main(void) {
    int arr[] = {10, 20, 30, 40, 50, 60};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    reverseArray(arr, n);
    printf("Reverse Array ->");
    for (int i = 0; i < n; i++) {
        printf(" %d", arr[i]);
    }
    printf("\n");
    return 0;
}
