/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>

#define MAX_COUNTING_RANGE 10000

/* Stable Counting Sort supporting negative integers via min-value offset normalization */
int countingSort(int arr[], int n) {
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
    if (rangeLong <= 0 || rangeLong > MAX_COUNTING_RANGE) {
        return -1;
    }

    int range = (int)rangeLong;
    int *count = (int *)calloc((size_t)range, sizeof(int));
    int *output = (int *)malloc((size_t)n * sizeof(int));
    if (count == NULL || output == NULL) {
        free(count);
        free(output);
        return -1;
    }

    for (int i = 0; i < n; i++) {
        count[arr[i] - minVal]++;
    }

    for (int i = 1; i < range; i++) {
        count[i] += count[i - 1];
    }

    /* Reverse traversal guarantees strict stability for duplicate keys */
    for (int i = n - 1; i >= 0; i--) {
        int shiftedKey = arr[i] - minVal;
        int destIndex = count[shiftedKey] - 1;
        output[destIndex] = arr[i];
        count[shiftedKey]--;
    }

    for (int i = 0; i < n; i++) {
        arr[i] = output[i];
    }

    free(count);
    free(output);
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

    if (countingSort(arr, n) != 0) {
        fprintf(stderr, "Counting Sort failed: unsupported range or allocation error.\n");
        return 1;
    }

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
