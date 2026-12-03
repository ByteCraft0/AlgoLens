public class JumpSearch {
    public static int jumpSearch(int[] arr, int target, int blockSize) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        int stride = blockSize >= 1 ? blockSize : Math.max(1, (int) Math.sqrt(n));
        int step = stride;
        int prev = 0;

        while (arr[Math.min(step, n) - 1] < target) {
            prev = step;
            step += stride;
            if (prev >= n) return -1;
        }

        int limit = Math.min(step, n);
        for (int i = prev; i < limit; i++) {
            if (arr[i] == target) return i;
            if (arr[i] > target) return -1;
        }
        return -1;
    }

    public static int jumpSearch(int[] arr, int target) {
        return jumpSearch(arr, target, 0);
    }
}
