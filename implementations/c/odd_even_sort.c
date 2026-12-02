/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>

static void swapValues(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

/* Odd-Even Transposition Sort alternating odd (1,2) and even (0,1) phases */
void oddEvenSort(int arr[], int n) {
    if (n <= 1) {
        return;
    }

    int sorted = 0;
    while (!sorted) {
        sorted = 1;

        for (int i = 1; i <= n - 2; i += 2) {
            if (arr[i] > arr[i + 1]) {
                swapValues(&arr[i], &arr[i + 1]);
                sorted = 0;
            }
        }

        for (int i = 0; i <= n - 2; i += 2) {
            if (arr[i] > arr[i + 1]) {
                swapValues(&arr[i], &arr[i + 1]);
                sorted = 0;
            }
        }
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

    printf("Original array: ");
    printArray(arr, n);

    oddEvenSort(arr, n);

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
