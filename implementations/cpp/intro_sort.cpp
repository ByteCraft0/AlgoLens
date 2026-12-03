#include <utility>
#include <vector>

void insertionSortRange(std::vector<int>& arr, int low, int high) {
    for (int i = low + 1; i <= high; i++) {
        int key = arr[i], j = i - 1;
        while (j >= low && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
        arr[j + 1] = key;
    }
}

void heapifyRange(std::vector<int>& arr, int offset, int heapSize, int i) {
    int largest = i, l = 2 * i + 1, r = 2 * i + 2;
    if (l < heapSize && arr[offset + l] > arr[offset + largest]) largest = l;
    if (r < heapSize && arr[offset + r] > arr[offset + largest]) largest = r;
    if (largest != i) {
        std::swap(arr[offset + i], arr[offset + largest]);
        heapifyRange(arr, offset, heapSize, largest);
    }
}

void heapSortRange(std::vector<int>& arr, int low, int high) {
    int len = high - low + 1;
    for (int i = len / 2 - 1; i >= 0; i--) heapifyRange(arr, low, len, i);
    for (int i = len - 1; i > 0; i--) {
        std::swap(arr[low], arr[low + i]);
        heapifyRange(arr, low, i, 0);
    }
}

void introSortUtil(std::vector<int>& arr, int low, int high, int depthLimit) {
    if (low >= high) return;
    if (high - low + 1 <= 4) { insertionSortRange(arr, low, high); return; }
    if (depthLimit == 0) { heapSortRange(arr, low, high); return; }
    int pivot = arr[high], i = low - 1;
    for (int j = low; j < high; j++) if (arr[j] <= pivot) std::swap(arr[++i], arr[j]);
    std::swap(arr[i + 1], arr[high]);
    int pi = i + 1;
    introSortUtil(arr, low, pi - 1, depthLimit - 1);
    introSortUtil(arr, pi + 1, high, depthLimit - 1);
}

void introSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int depthLimit = 0;
    for (int m = n; m > 1; m >>= 1) depthLimit += 2;
    introSortUtil(arr, 0, n - 1, depthLimit);
}
