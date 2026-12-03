#include <algorithm>
#include <vector>

long long containerWithMostWater(const std::vector<int>& height) {
    if (height.size() < 2) return 0LL;
    int left = 0;
    int right = static_cast<int>(height.size()) - 1;
    long long maxArea = 0LL;
    while (left < right) {
        long long minH = std::min(static_cast<long long>(height[left]), static_cast<long long>(height[right]));
        long long area = minH * static_cast<long long>(right - left);
        maxArea = std::max(maxArea, area);
        if (height[left] <= height[right]) {
            left++;
        } else {
            right--;
        }
    }
    return maxArea;
}
