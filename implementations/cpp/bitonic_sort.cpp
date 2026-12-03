#include <algorithm>
#include <vector>

void compareAndSwap(std::vector<int>& arr, int i, int j, bool dir) {
    if ((dir && arr[i] > arr[j]) || (!dir && arr[i] < arr[j])) {
        std::swap(arr[i], arr[j]);
    }
}

void bitonicMerge(std::vector<int>& arr, int low, int cnt, bool dir) {
    if (cnt > 1) {
        int k = cnt / 2;
        for (int i = low; i < low + k; i++) compareAndSwap(arr, i, i + k, dir);
        bitonicMerge(arr, low, k, dir);
        bitonicMerge(arr, low + k, k, dir);
    }
}

void bitonicSortRange(std::vector<int>& arr, int low, int cnt, bool dir) {
    if (cnt > 1) {
        int k = cnt / 2;
        bitonicSortRange(arr, low, k, true);
        bitonicSortRange(arr, low + k, k, false);
        bitonicMerge(arr, low, cnt, dir);
    }
}
