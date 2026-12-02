/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>

static void swapValues(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

/* Dutch National Flag 3-Way Quick Sort partitioning into (< pivot), (== pivot), (> pivot) */
void threeWayQuickSort(int arr[], int low, int high) {
    if (low >= high) {
        return;
    }

    int pivot = arr[low];
    int lt = low;
    int gt = high;
    int i = low + 1;

    while (i <= gt) {
        if (arr[i] < pivot) {
            swapValues(&arr[lt], &arr[i]);
            lt++;
            i++;
        } else if (arr[i] > pivot) {
            swapValues(&arr[i], &arr[gt]);
            gt--;
        } else {
            i++;
        }
    }

    threeWayQuickSort(arr, low, lt - 1);
    threeWayQuickSort(arr, gt + 1, high);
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

    threeWayQuickSort(arr, 0, n - 1);

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
