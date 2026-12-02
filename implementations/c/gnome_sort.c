/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>

static void swapValues(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

/* Single-index Gnome Sort advancing forward and backtracking on inversions */
void gnomeSort(int arr[], int n) {
    int index = 0;
    while (index < n) {
        if (index == 0) {
            index++;
        } else if (arr[index] >= arr[index - 1]) {
            index++;
        } else {
            swapValues(&arr[index], &arr[index - 1]);
            index--;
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

    gnomeSort(arr, n);

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
