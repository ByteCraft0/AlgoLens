public class ExponentialSearch {
    public static int exponentialSearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        if (arr[0] == target) return 0;

        int bound = 1;
        while (bound < n && arr[bound] < target) {
            bound *= 2;
        }

        int low = bound / 2;
        int high = Math.min(bound, n - 1);
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }
}
