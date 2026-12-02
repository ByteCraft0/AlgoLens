/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>
#include <stdlib.h>

/* Stable LSD counting pass by digit at exponent exp in chosen radix base */
static int countingPassByDigit(int arr[], int n, long long exp, int base) {
    int *count = (int *)calloc((size_t)base, sizeof(int));
    int *output = (int *)malloc((size_t)n * sizeof(int));
    if (count == NULL || output == NULL) {
        free(count);
        free(output);
        return -1;
    }

    for (int i = 0; i < n; i++) {
        int digit = (int)((arr[i] / exp) % base);
        count[digit]++;
    }

    for (int d = 1; d < base; d++) {
        count[d] += count[d - 1];
    }

    for (int i = n - 1; i >= 0; i--) {
        int digit = (int)((arr[i] / exp) % base);
        output[count[digit] - 1] = arr[i];
        count[digit]--;
    }

    for (int i = 0; i < n; i++) {
        arr[i] = output[i];
    }

    free(count);
    free(output);
    return 0;
}

/* LSD Radix Sort for non-negative integers in base 10 */
int radixSort(int arr[], int n) {
    if (n <= 1) {
        return 0;
    }

    int maxVal = arr[0];
    for (int i = 0; i < n; i++) {
        if (arr[i] < 0) {
            return -1; /* Negative values require signed offset normalization */
        }
        if (arr[i] > maxVal) {
            maxVal = arr[i];
        }
    }

    const int base = 10;
    long long exp = 1;
    while (maxVal / exp > 0) {
        if (countingPassByDigit(arr, n, exp, base) != 0) {
            return -1;
        }
        if (exp > (long long)maxVal / base) {
            break; /* Prevent signed multiplication overflow */
        }
        exp *= base;
    }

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

    if (radixSort(arr, n) != 0) {
        fprintf(stderr, "Radix Sort failed: negative input or allocation error.\n");
        return 1;
    }

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
