/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Trapping Rain Water (Two-Pointer Envelope Method)
 * Requires non-negative elevation heights. Returns 0 when n < 3.
 * Maintains leftMax and rightMax in long long so elevation sums never overflow.
 * Time: O(n) | Auxiliary Space: O(1)
 */
long long trappingRainWater(const int height[], int n) {
    if (height == NULL || n < 3) {
        return 0LL;
    }

    int left = 0;
    int right = n - 1;
    long long leftMax = 0LL;
    long long rightMax = 0LL;
    long long totalWater = 0LL;

    while (left < right) {
        long long hLeft = (long long)height[left];
        long long hRight = (long long)height[right];
        if (hLeft <= hRight) {
            if (hLeft >= leftMax) {
                leftMax = hLeft;
            } else {
                totalWater += leftMax - hLeft;
            }
            left++;
        } else {
            if (hRight >= rightMax) {
                rightMax = hRight;
            } else {
                totalWater += rightMax - hRight;
            }
            right--;
        }
    }
    return totalWater;
}

int main(void) {
    int height[] = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1};
    int n = (int)(sizeof(height) / sizeof(height[0]));
    long long water = trappingRainWater(height, n);
    printf("Trapping Rain Water -> totalWater=%lld\n", water);
    return 0;
}
