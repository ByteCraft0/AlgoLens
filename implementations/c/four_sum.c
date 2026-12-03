/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>
#include <stdlib.h>

static void insertionSortAscending(int arr[], int n) {
    for (int i = 1; i < n; i++) {
        int key = arr[i];
        int j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

/*
 * Four Sum (Sort Preprocessing + Dual Outer Anchors + Opposite-Direction Two Pointers)
 * Finds unique sorted quadruplets (a, b, c, d) summing to target.
 * Writes up to maxQuads tuples into outQuads[][4]. Returns count written.
 * Time: O(n^3) | Auxiliary Space: O(n) for sorting copy (excluding output storage)
 */
int fourSum(const int arr[], int n, long long target, int outQuads[][4], int maxQuads) {
    if (arr == NULL || n < 4 || outQuads == NULL || maxQuads <= 0) {
        return 0;
    }

    int *sorted = (int *)malloc((size_t)n * sizeof(int));
    if (sorted == NULL) {
        return 0;
    }
    for (int idx = 0; idx < n; idx++) {
        sorted[idx] = arr[idx];
    }
    insertionSortAscending(sorted, n);

    int count = 0;
    for (int i = 0; i < n - 3; i++) {
        if (i > 0 && sorted[i] == sorted[i - 1]) {
            continue;
        }
        for (int j = i + 1; j < n - 2; j++) {
            if (j > i + 1 && sorted[j] == sorted[j - 1]) {
                continue;
            }
            int left = j + 1;
            int right = n - 1;
            while (left < right) {
                long long sum = (long long)sorted[i]
                    + (long long)sorted[j]
                    + (long long)sorted[left]
                    + (long long)sorted[right];
                if (sum == target) {
                    if (count < maxQuads) {
                        outQuads[count][0] = sorted[i];
                        outQuads[count][1] = sorted[j];
                        outQuads[count][2] = sorted[left];
                        outQuads[count][3] = sorted[right];
                        count++;
                    }
                    while (left < right && sorted[left] == sorted[left + 1]) {
                        left++;
                    }
                    while (left < right && sorted[right] == sorted[right - 1]) {
                        right--;
                    }
                    left++;
                    right--;
                } else if (sum < target) {
                    left++;
                } else {
                    right--;
                }
            }
        }
    }

    free(sorted);
    return count;
}

int main(void) {
    int arr[] = {1, 0, -1, 0, -2, 2};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int quads[16][4];
    int count = fourSum(arr, n, 0LL, quads, 16);
    printf("Four Sum target=0 -> count=%d", count);
    for (int i = 0; i < count; i++) {
        printf(" [%d,%d,%d,%d]", quads[i][0], quads[i][1], quads[i][2], quads[i][3]);
    }
    printf("\n");
    return 0;
}
