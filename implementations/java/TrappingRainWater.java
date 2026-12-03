public class TrappingRainWater {
    public static long trappingRainWater(int[] height) {
        if (height == null || height.length < 3) return 0L;
        int left = 0;
        int right = height.length - 1;
        long leftMax = 0L;
        long rightMax = 0L;
        long totalWater = 0L;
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
}
