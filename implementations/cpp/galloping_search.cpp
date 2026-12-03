#include <algorithm>
#include <vector>

int gallopingSearch(const std::vector<int>& arr, int target, int startHint = 0) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    int hint = std::max(0, std::min(startHint, n - 1));
    if (arr[hint] == target) return hint;

    int low = 0, high = n - 1;
    if (arr[hint] < target) {
        int prevOffset = 0, offset = 1;
        while (hint + offset < n && arr[hint + offset] < target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = hint + prevOffset + 1;
        high = std::min(hint + offset, n - 1);
    } else {
        int prevOffset = 0, offset = 1;
        while (hint - offset >= 0 && arr[hint - offset] > target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = std::max(hint - offset, 0);
        high = hint - prevOffset - 1;
    }

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}
