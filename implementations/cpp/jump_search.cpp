#include <algorithm>
#include <cmath>
#include <vector>

int jumpSearch(const std::vector<int>& arr, int target, int blockSize = 0) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    int step = blockSize >= 1 ? blockSize : std::max(1, static_cast<int>(std::sqrt(n)));
    int stride = step;
    int prev = 0;

    while (arr[std::min(step, n) - 1] < target) {
        prev = step;
        step += stride;
        if (prev >= n) return -1;
    }

    int limit = std::min(step, n);
    for (int i = prev; i < limit; i++) {
        if (arr[i] == target) return i;
        if (arr[i] > target) return -1;
    }
    return -1;
}
