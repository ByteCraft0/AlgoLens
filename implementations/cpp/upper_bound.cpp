#include <vector>

int upperBound(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size());

    while (low < high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] <= target) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    return low;
}
