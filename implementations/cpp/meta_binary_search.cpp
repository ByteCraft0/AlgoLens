#include <vector>

int metaBinarySearch(const std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;

    int lg = 0;
    int temp = n - 1;
    while (temp > 0) {
        lg++;
        temp >>= 1;
    }
    if (lg == 0) lg = 1;

    int pos = 0;
    for (int bit = lg - 1; bit >= 0; bit--) {
        if (arr[pos] == target) return pos;
        int newPos = pos | (1 << bit);
        if (newPos < n && arr[newPos] <= target) {
            pos = newPos;
        }
    }
    return (arr[pos] == target) ? pos : -1;
}
