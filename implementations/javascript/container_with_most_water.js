export function containerWithMostWater(height) {
    if (!Array.isArray(height) || height.length < 2) return 0;
    let left = 0;
    let right = height.length - 1;
    let maxArea = 0;
    while (left < right) {
        const minH = Math.min(height[left], height[right]);
        const area = minH * (right - left);
        if (area > maxArea) maxArea = area;
        if (height[left] <= height[right]) {
            left++;
        } else {
            right--;
        }
    }
    return maxArea;
}
