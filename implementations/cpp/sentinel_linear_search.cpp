#include <vector>

int sentinelLinearSearch(std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    int last = arr[n - 1];
    arr[n - 1] = target;
    int i = 0;
    while (arr[i] != target) {
        i++;
    }
    arr[n - 1] = last;
    if (i < n - 1 || arr[n - 1] == target) {
        return i;
    }
    return -1;
}
