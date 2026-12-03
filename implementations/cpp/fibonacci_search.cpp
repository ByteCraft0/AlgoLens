#include <algorithm>
#include <vector>

int fibonacciSearch(const std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;

    int fibM2 = 0;
    int fibM1 = 1;
    int fibM = fibM2 + fibM1;
    while (fibM < n) {
        fibM2 = fibM1;
        fibM1 = fibM;
        fibM = fibM2 + fibM1;
    }

    int offset = -1;
    while (fibM > 1) {
        int i = std::min(offset + fibM2, n - 1);
        if (arr[i] < target) {
            fibM = fibM1;
            fibM1 = fibM2;
            fibM2 = fibM - fibM1;
            offset = i;
        } else if (arr[i] > target) {
            fibM = fibM2;
            fibM1 = fibM1 - fibM2;
            fibM2 = fibM - fibM1;
        } else {
            return i;
        }
    }

    if (fibM1 > 0 && offset + 1 < n && arr[offset + 1] == target) {
        return offset + 1;
    }
    return -1;
}
