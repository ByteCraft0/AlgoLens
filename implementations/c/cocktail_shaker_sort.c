/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>

static void swapValues(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

/* Bidirectional Cocktail Shaker Sort with early termination */
void cocktailShakerSort(int arr[], int n) {
    if (n <= 1) {
        return;
    }

    int start = 0;
    int end = n - 1;
    int swapped = 1;

    while (swapped && start < end) {
        swapped = 0;
        for (int i = start; i < end; i++) {
            if (arr[i] > arr[i + 1]) {
                swapValues(&arr[i], &arr[i + 1]);
                swapped = 1;
            }
        }
        if (!swapped) {
            break;
        }

        end--;
        swapped = 0;
        for (int i = end - 1; i >= start; i--) {
            if (arr[i] > arr[i + 1]) {
                swapValues(&arr[i], &arr[i + 1]);
                swapped = 1;
            }
        }
        start++;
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

    cocktailShakerSort(arr, n);

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
