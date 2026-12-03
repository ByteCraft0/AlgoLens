/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Move Zeroes (Read / Write Compaction + Tail Zero Fill)
 * Moves all non-zero elements forward while preserving relative order,
 * then fills positions [write .. n - 1] with zeroes.
 * Time: O(n) | Auxiliary Space: O(1)
 */
void moveZeroes(int arr[], int n) {
    if (arr == NULL || n <= 1) {
        return;
    }
    int write = 0;
    for (int read = 0; read < n; read++) {
        if (arr[read] != 0) {
            arr[write] = arr[read];
            write++;
        }
    }
    while (write < n) {
        arr[write] = 0;
        write++;
    }
}

int main(void) {
    int arr[] = {0, 1, 0, 3, 12, 0, 5};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    moveZeroes(arr, n);
    printf("Move Zeroes ->");
    for (int i = 0; i < n; i++) {
        printf(" %d", arr[i]);
    }
    printf("\n");
    return 0;
}
