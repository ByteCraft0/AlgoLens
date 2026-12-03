#include <vector>

int interpolationSearch(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;

    while (low <= high && target >= arr[low] && target <= arr[high]) {
        if (arr[low] == arr[high]) {
            return (arr[low] == target) ? low : -1;
        }
        double ratio = (static_cast<double>(target) - static_cast<double>(arr[low])) / (static_cast<double>(arr[high]) - static_cast<double>(arr[low]));
        int pos = low + static_cast<int>(ratio * (high - low));
        if (pos < low) pos = low;
        if (pos > high) pos = high;

        if (arr[pos] == target) return pos;
        if (arr[pos] < target) low = pos + 1;
        else high = pos - 1;
    }
    return -1;
}
