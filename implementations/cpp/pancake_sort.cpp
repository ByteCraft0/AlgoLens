#include <algorithm>
#include <vector>

void flipPrefix(std::vector<int>& arr, int k) {
    int left = 0, right = k;
    while (left < right) std::swap(arr[left++], arr[right--]);
}

void pancakeSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int currSize = n; currSize > 1; currSize--) {
        int maxIdx = 0;
        for (int i = 1; i < currSize; i++) if (arr[i] > arr[maxIdx]) maxIdx = i;
        if (maxIdx != currSize - 1) {
            if (maxIdx > 0) flipPrefix(arr, maxIdx);
            flipPrefix(arr, currSize - 1);
        }
    }
}
