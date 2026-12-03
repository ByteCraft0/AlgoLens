public class SentinelLinearSearch {
    public static int sentinelLinearSearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        int last = arr[n - 1];
        arr[n - 1] = target;
        int i = 0;
        while (arr[i] != target) {
            i++;
        }
        arr[n - 1] = last;
        if (i < n - 1 || arr[n - 1] == target) {
            return i;
        }
        return -1;
    }
}
