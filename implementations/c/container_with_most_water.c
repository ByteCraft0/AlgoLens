/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.2 */
#include <stdio.h>

/*
 * Container With Most Water (Opposite-Direction Two Pointers)
 * Requires non-negative vertical line heights. Need at least 2 lines to form a container.
 * Uses long long for width * min(height[left], height[right]) to prevent overflow.
 * Time: O(n) | Auxiliary Space: O(1)
 */
long long containerWithMostWater(const int height[], int n, int *bestLeft, int *bestRight) {
    if (bestLeft != NULL) *bestLeft = -1;
    if (bestRight != NULL) *bestRight = -1;
    if (height == NULL || n < 2) {
        return 0LL;
    }

    int left = 0;
    int right = n - 1;
    long long maxArea = 0LL;

    while (left < right) {
        long long hLeft = (long long)height[left];
        long long hRight = (long long)height[right];
        long long minHeight = hLeft < hRight ? hLeft : hRight;
        long long width = (long long)(right - left);
        long long area = minHeight * width;

        if (area > maxArea) {
            maxArea = area;
            if (bestLeft != NULL) *bestLeft = left;
            if (bestRight != NULL) *bestRight = right;
        }

        if (hLeft <= hRight) {
            left++;
        } else {
            right--;
        }
    }
    return maxArea;
}

int main(void) {
    int height[] = {1, 8, 6, 2, 5, 4, 8, 3, 7};
    int n = (int)(sizeof(height) / sizeof(height[0]));
    int l = -1;
    int r = -1;
    long long area = containerWithMostWater(height, n, &l, &r);
    printf("Container With Most Water -> maxArea=%lld pair=(%d, %d)\n", area, l, r);
    return 0;
}
