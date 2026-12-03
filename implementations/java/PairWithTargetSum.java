public class PairWithTargetSum {
    public static int[] pairWithTargetSum(int[] arr, long target) {
        if (arr == null || arr.length < 2) return new int[] { -1, -1 };
        int left = 0;
        int right = arr.length - 1;
        while (left < right) {
            long sum = (long) arr[left] + (long) arr[right];
            if (sum == target) {
                return new int[] { left, right };
            }
            if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
        return new int[] { -1, -1 };
    }
}
