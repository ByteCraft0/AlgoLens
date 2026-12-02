/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>

static void swapValues(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

/* Comb Sort using standard integer shrink factor 10 / 13 (~1.3) */
void combSort(int arr[], int n) {
    if (n <= 1) {
        return;
    }

    int gap = n;
    int swapped = 1;

    while (gap != 1 || swapped) {
        gap = (gap * 10) / 13;
        if (gap < 1) {
            gap = 1;
        }

        swapped = 0;
        for (int i = 0; i + gap < n; i++) {
            if (arr[i] > arr[i + gap]) {
                swapValues(&arr[i], &arr[i + gap]);
                swapped = 1;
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

    combSort(arr, n);

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
