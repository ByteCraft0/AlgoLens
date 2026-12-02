/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>

static void compareAndSwap(int arr[], int i, int j, int dir) {
    if ((dir == 1 && arr[i] > arr[j]) || (dir == 0 && arr[i] < arr[j])) {
        int temp = arr[i];
        arr[i] = arr[j];
        arr[j] = temp;
    }
}

static void bitonicMerge(int arr[], int low, int cnt, int dir) {
    if (cnt > 1) {
        int k = cnt / 2;
        for (int i = low; i < low + k; i++) {
            compareAndSwap(arr, i, i + k, dir);
        }
        bitonicMerge(arr, low, k, dir);
        bitonicMerge(arr, low + k, k, dir);
    }
}

static void bitonicSortRange(int arr[], int low, int cnt, int dir) {
    if (cnt > 1) {
        int k = cnt / 2;
        bitonicSortRange(arr, low, k, 1);
        bitonicSortRange(arr, low + k, k, 0);
        bitonicMerge(arr, low, cnt, dir);
    }
}

/* Bitonic Sorting Network requiring power-of-two array length n = 2^k */
int bitonicSort(int arr[], int n) {
    if (n <= 1) {
        return 0;
    }
    if ((n & (n - 1)) != 0) {
        return -1;
    }
    bitonicSortRange(arr, 0, n, 1);
    return 0;
}

static void printArray(const int arr[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d%s", arr[i], (i + 1 < n) ? " " : "");
    }
    printf("\n");
}

int main(void) {
    /* Adapted to n = 8 (2^3) for canonical power-of-two Bitonic Sorting Network */
    int arr[] = {38, 27, 43, 3, 9, 82, 10, 19};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));

    printf("Original array: ");
    printArray(arr, n);

    if (bitonicSort(arr, n) != 0) {
        fprintf(stderr, "Bitonic Sort requires a power-of-two array length.\n");
        return 1;
    }

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
