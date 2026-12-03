#include <vector>

int uniformBinarySearch(const std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;

    std::vector<int> delta;
    long long power = 1;
    while (true) {
        int d = static_cast<int>((static_cast<long long>(n) + power) / (power * 2));
        delta.push_back(d);
        if (d == 0) break;
        power *= 2;
    }

    int i = delta[0] - 1;
    int k = 1;
    while (k < static_cast<int>(delta.size())) {
        if (i < 0) {
            if (delta[k] == 0) return -1;
            i += delta[k++];
        } else if (i >= n) {
            if (delta[k] == 0) return -1;
            i -= delta[k++];
        } else if (arr[i] == target) {
            return i;
        } else if (delta[k] == 0) {
            return -1;
        } else if (arr[i] < target) {
            i += delta[k++];
        } else {
            i -= delta[k++];
        }
    }
    return -1;
}
