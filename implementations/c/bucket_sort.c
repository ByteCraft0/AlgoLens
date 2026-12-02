/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>
#include <stdlib.h>

static void insertionSortBucket(int arr[], int size) {
    for (int i = 1; i < size; i++) {
        int key = arr[i];
        int j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

/* Uniform range-mapped Bucket Sort supporting negative integers and equal values */
int bucketSort(int arr[], int n, int bucketCount) {
    if (n <= 1) {
        return 0;
    }
    if (bucketCount <= 0) {
        bucketCount = 5;
    }

    int minVal = arr[0];
    int maxVal = arr[0];
    for (int i = 1; i < n; i++) {
        if (arr[i] < minVal) minVal = arr[i];
        if (arr[i] > maxVal) maxVal = arr[i];
    }

    if (minVal == maxVal) {
        return 0; /* Guard against zero range */
    }

    int **buckets = (int **)calloc((size_t)bucketCount, sizeof(int *));
    int *sizes = (int *)calloc((size_t)bucketCount, sizeof(int));
    if (buckets == NULL || sizes == NULL) {
        free(buckets);
        free(sizes);
        return -1;
    }

    for (int b = 0; b < bucketCount; b++) {
        buckets[b] = (int *)malloc((size_t)n * sizeof(int));
        if (buckets[b] == NULL) {
            for (int prev = 0; prev < b; prev++) free(buckets[prev]);
            free(buckets);
            free(sizes);
            return -1;
        }
    }

    long long span = (long long)maxVal - (long long)minVal;
    for (int i = 0; i < n; i++) {
        long long offset = (long long)arr[i] - (long long)minVal;
        int bIdx = (int)((offset * (bucketCount - 1)) / span);
        if (bIdx < 0) bIdx = 0;
        if (bIdx >= bucketCount) bIdx = bucketCount - 1;
        buckets[bIdx][sizes[bIdx]++] = arr[i];
    }

    int writeIdx = 0;
    for (int b = 0; b < bucketCount; b++) {
        insertionSortBucket(buckets[b], sizes[b]);
        for (int k = 0; k < sizes[b]; k++) {
            arr[writeIdx++] = buckets[b][k];
        }
        free(buckets[b]);
    }

    free(buckets);
    free(sizes);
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

    if (bucketSort(arr, n, 5) != 0) {
        fprintf(stderr, "Bucket Sort failed: allocation error.\n");
        return 1;
    }

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
