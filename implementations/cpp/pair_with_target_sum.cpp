#include <utility>
#include <vector>

std::pair<int, int> pairWithTargetSum(const std::vector<int>& arr, long long target) {
    int left = 0;
    int right = static_cast<int>(arr.size()) - 1;
    while (left < right) {
        long long sum = static_cast<long long>(arr[left]) + static_cast<long long>(arr[right]);
        if (sum == target) {
            return {left, right};
        }
        if (sum < target) {
            left++;
        } else {
            right--;
        }
    }
    return {-1, -1};
}
