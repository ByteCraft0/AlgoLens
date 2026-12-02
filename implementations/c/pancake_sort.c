/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>

/* Reverses prefix arr[0..k] in place */
static void flipPrefix(int arr[], int k) {
    int left = 0;
    int right = k;
    while (left < right) {
        int temp = arr[left];
        arr[left] = arr[right];
        arr[right] = temp;
        left++;
        right--;
    }
}

static int findMaxIndex(const int arr[], int n) {
    int maxIdx = 0;
    for (int i = 1; i < n; i++) {
        if (arr[i] > arr[maxIdx]) {
            maxIdx = i;
        }
    }
    return maxIdx;
}

/* Pancake Sort using only prefix reversal flips flipPrefix(arr, k) */
void pancakeSort(int arr[], int n) {
    for (int currSize = n; currSize > 1; currSize--) {
        int maxIdx = findMaxIndex(arr, currSize);
        if (maxIdx != currSize - 1) {
            if (maxIdx > 0) {
                flipPrefix(arr, maxIdx);
            }
            flipPrefix(arr, currSize - 1);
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

    pancakeSort(arr, n);

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
