/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>
#include <stdlib.h>

/* Strand Sort extracting monotonic non-decreasing subsequences and merging stably */
int strandSort(int arr[], int n) {
    if (n <= 1) {
        return 0;
    }

    int *remaining = (int *)malloc((size_t)n * sizeof(int));
    int *strand = (int *)malloc((size_t)n * sizeof(int));
    int *result = (int *)malloc((size_t)n * sizeof(int));
    int *merged = (int *)malloc((size_t)n * sizeof(int));
    if (!remaining || !strand || !result || !merged) {
        free(remaining);
        free(strand);
        free(result);
        free(merged);
        return -1;
    }

    for (int i = 0; i < n; i++) {
        remaining[i] = arr[i];
    }
    int remLen = n;
    int resLen = 0;

    while (remLen > 0) {
        int strandLen = 0;
        int nextRemLen = 0;

        strand[strandLen++] = remaining[0];
        for (int i = 1; i < remLen; i++) {
            if (remaining[i] >= strand[strandLen - 1]) {
                strand[strandLen++] = remaining[i];
            } else {
                remaining[nextRemLen++] = remaining[i];
            }
        }
        remLen = nextRemLen;

        /* Merge result[0..resLen-1] and strand[0..strandLen-1] stably */
        int i = 0;
        int j = 0;
        int k = 0;
        while (i < resLen && j < strandLen) {
            if (result[i] <= strand[j]) {
                merged[k++] = result[i++];
            } else {
                merged[k++] = strand[j++];
            }
        }
        while (i < resLen) {
            merged[k++] = result[i++];
        }
        while (j < strandLen) {
            merged[k++] = strand[j++];
        }

        resLen = k;
        for (int m = 0; m < resLen; m++) {
            result[m] = merged[m];
        }
    }

    for (int i = 0; i < n; i++) {
        arr[i] = result[i];
    }

    free(remaining);
    free(strand);
    free(result);
    free(merged);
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

    if (strandSort(arr, n) != 0) {
        fprintf(stderr, "Strand Sort failed: allocation error.\n");
        return 1;
    }

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
