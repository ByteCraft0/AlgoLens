public class ContainerWithMostWater {
    public static long containerWithMostWater(int[] height) {
        if (height == null || height.length < 2) return 0L;
        int left = 0;
        int right = height.length - 1;
        long maxArea = 0L;
        while (left < right) {
            long minH = Math.min((long) height[left], (long) height[right]);
            long area = minH * (long) (right - left);
            maxArea = Math.max(maxArea, area);
            if (height[left] <= height[right]) {
                left++;
            } else {
                right--;
            }
        }
        return maxArea;
    }
}
