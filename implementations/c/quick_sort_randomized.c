/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>
#include <stdlib.h>

static void swapValues(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

static int partitionLomuto(int arr[], int low, int high) {
    int pivot = arr[high];
    int i = low - 1;
    for (int j = low; j < high; j++) {
        if (arr[j] <= pivot) {
            i++;
            swapValues(&arr[i], &arr[j]);
        }
    }
    swapValues(&arr[i + 1], &arr[high]);
    return i + 1;
}

/* Uses C stdlib rand() seeded explicitly in main(); browser adapter uses seeded Mulberry32 */
static int randomizedPartition(int arr[], int low, int high) {
    int span = high - low + 1;
    int randomIndex = low + (rand() % span);
    swapValues(&arr[randomIndex], &arr[high]);
    return partitionLomuto(arr, low, high);
}

void randomizedQuickSort(int arr[], int low, int high) {
    if (low < high) {
        int pi = randomizedPartition(arr, low, high);
        randomizedQuickSort(arr, low, pi - 1);
        randomizedQuickSort(arr, pi + 1, high);
    }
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

    srand(42U);
    printf("Original array: ");
    printArray(arr, n);

    randomizedQuickSort(arr, 0, n - 1);

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
