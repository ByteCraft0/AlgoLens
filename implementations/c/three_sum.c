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
 * Three Sum (Sort Preprocessing + Fixed Anchor + Opposite-Direction Two Pointers)
 * Finds unique sorted value triplets (a, b, c) such that a + b + c == target.
 * Writes up to maxTriplets tuples into outTriplets[][3]. Returns count written.
 * Time: O(n^2) | Auxiliary Space: O(n) for sorting copy (excluding output storage)
 */
int threeSum(const int arr[], int n, long long target, int outTriplets[][3], int maxTriplets) {
    if (arr == NULL || n < 3 || outTriplets == NULL || maxTriplets <= 0) {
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
    for (int i = 0; i < n - 2; i++) {
        if (i > 0 && sorted[i] == sorted[i - 1]) {
            continue;
        }
        int left = i + 1;
        int right = n - 1;
        while (left < right) {
            long long sum = (long long)sorted[i] + (long long)sorted[left] + (long long)sorted[right];
            if (sum == target) {
                if (count < maxTriplets) {
                    outTriplets[count][0] = sorted[i];
                    outTriplets[count][1] = sorted[left];
                    outTriplets[count][2] = sorted[right];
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

    free(sorted);
    return count;
}

int main(void) {
    int arr[] = {-1, 0, 1, 2, -1, -4};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int triplets[16][3];
    int count = threeSum(arr, n, 0LL, triplets, 16);
    printf("Three Sum target=0 -> count=%d", count);
    for (int i = 0; i < count; i++) {
        printf(" [%d,%d,%d]", triplets[i][0], triplets[i][1], triplets[i][2]);
    }
    printf("\n");
    return 0;
}
