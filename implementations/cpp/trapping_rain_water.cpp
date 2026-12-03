#include <vector>

long long trappingRainWater(const std::vector<int>& height) {
    if (height.size() < 3) return 0LL;
    int left = 0;
    int right = static_cast<int>(height.size()) - 1;
    long long leftMax = 0LL;
    long long rightMax = 0LL;
    long long totalWater = 0LL;
    while (left < right) {
        if (height[left] <= height[right]) {
            if (height[left] >= leftMax) {
                leftMax = height[left];
            } else {
                totalWater += leftMax - height[left];
            }
            left++;
        } else {
            if (height[right] >= rightMax) {
                rightMax = height[right];
            } else {
                totalWater += rightMax - height[right];
            }
            right--;
        }
    }
    return totalWater;
}
