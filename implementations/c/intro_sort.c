/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>

/* Educational threshold of 4 allows interactive n <= 50 visualization of all 3 stages */
#define INTRO_SIZE_THRESHOLD 4

static void swapValues(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

static void insertionSortRange(int arr[], int low, int high) {
    for (int i = low + 1; i <= high; i++) {
        int key = arr[i];
        int j = i - 1;
        while (j >= low && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

static void heapifySubarray(int arr[], int offset, int heapSize, int i) {
    int largest = i;
    int left = 2 * i + 1;
    int right = 2 * i + 2;

    if (left < heapSize && arr[offset + left] > arr[offset + largest]) {
        largest = left;
    }
    if (right < heapSize && arr[offset + right] > arr[offset + largest]) {
        largest = right;
    }
    if (largest != i) {
        swapValues(&arr[offset + i], &arr[offset + largest]);
        heapifySubarray(arr, offset, heapSize, largest);
    }
}

static void heapSortRange(int arr[], int low, int high) {
    int len = high - low + 1;
    for (int i = len / 2 - 1; i >= 0; i--) {
        heapifySubarray(arr, low, len, i);
    }
    for (int i = len - 1; i > 0; i--) {
        swapValues(&arr[low], &arr[low + i]);
        heapifySubarray(arr, low, i, 0);
    }
}

static int partitionRange(int arr[], int low, int high) {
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

static void introSortUtil(int arr[], int low, int high, int depthLimit) {
    if (low >= high) {
        return;
    }
    int size = high - low + 1;
    if (size <= INTRO_SIZE_THRESHOLD) {
        insertionSortRange(arr, low, high);
        return;
    }
    if (depthLimit == 0) {
        heapSortRange(arr, low, high);
        return;
    }
    int pi = partitionRange(arr, low, high);
    introSortUtil(arr, low, pi - 1, depthLimit - 1);
    introSortUtil(arr, pi + 1, high, depthLimit - 1);
}

/* IntroSort with 2 * floor(log2(n)) depth budget */
void introSort(int arr[], int n) {
    if (n <= 1) {
        return;
    }
    int log2n = 0;
    for (int m = n; m > 1; m >>= 1) {
        log2n++;
    }
    int depthLimit = 2 * log2n;
    introSortUtil(arr, 0, n - 1, depthLimit);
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

    introSort(arr, n);

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
