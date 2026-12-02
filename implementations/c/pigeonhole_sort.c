/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>
#include <stdlib.h>

#define MAX_PIGEONHOLE_RANGE 10000

/* Stable Pigeonhole Sort using per-value FIFO queues and min offset normalization */
int pigeonholeSort(int arr[], int n) {
    if (n <= 1) {
        return 0;
    }

    int minVal = arr[0];
    int maxVal = arr[0];
    for (int i = 1; i < n; i++) {
        if (arr[i] < minVal) minVal = arr[i];
        if (arr[i] > maxVal) maxVal = arr[i];
    }

    long long rangeLong = (long long)maxVal - (long long)minVal + 1LL;
    if (rangeLong <= 0 || rangeLong > MAX_PIGEONHOLE_RANGE) {
        return -1;
    }

    int range = (int)rangeLong;
    int *counts = (int *)calloc((size_t)range, sizeof(int));
    if (counts == NULL) {
        return -1;
    }

    for (int i = 0; i < n; i++) {
        counts[arr[i] - minVal]++;
    }

    int **holes = (int **)calloc((size_t)range, sizeof(int *));
    int *filled = (int *)calloc((size_t)range, sizeof(int));
    if (holes == NULL || filled == NULL) {
        free(counts);
        free(holes);
        free(filled);
        return -1;
    }

    for (int h = 0; h < range; h++) {
        if (counts[h] > 0) {
            holes[h] = (int *)malloc((size_t)counts[h] * sizeof(int));
            if (holes[h] == NULL) {
                for (int prev = 0; prev < h; prev++) free(holes[prev]);
                free(holes);
                free(filled);
                free(counts);
                return -1;
            }
        }
    }

    for (int i = 0; i < n; i++) {
        int h = arr[i] - minVal;
        holes[h][filled[h]++] = arr[i];
    }

    int writeIdx = 0;
    for (int h = 0; h < range; h++) {
        for (int j = 0; j < filled[h]; j++) {
            arr[writeIdx++] = holes[h][j];
        }
        free(holes[h]);
    }

    free(holes);
    free(filled);
    free(counts);
    return 0;
}

static void printArray(const int arr[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d%s", arr[i], (i + 1 < n) ? " " : "");
    }
    printf("\n");
}

int main(void) {
    int arr[] = {38, 27, 43, 3, 9, 82, 10};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));

    printf("Original array: ");
    printArray(arr, n);

    if (pigeonholeSort(arr, n) != 0) {
        fprintf(stderr, "Pigeonhole Sort failed: unsupported range or allocation error.\n");
        return 1;
    }

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
