#include <vector>

int binarySearchRange(const std::vector<int>& arr, int low, int high, int target) {
    if (low > high) {
        return -1;
    }
    int mid = low + (high - low) / 2;
    if (arr[mid] == target) {
        return mid;
    }
    if (arr[mid] < target) {
        return binarySearchRange(arr, mid + 1, high, target);
    }
    return binarySearchRange(arr, low, mid - 1, target);
}

int binarySearchRecursive(const std::vector<int>& arr, int target) {
    if (arr.empty()) return -1;
    return binarySearchRange(arr, 0, static_cast<int>(arr.size()) - 1, target);
}
