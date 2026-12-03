public class BinarySearchRecursive {
    private static int binarySearchRange(int[] arr, int low, int high, int target) {
        if (low > high) {
            return -1;
        }
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) {
            return mid;
        }
        if (arr[mid] < target) {
            return binarySearchRange(arr, mid + 1, high, target);
        }
        return binarySearchRange(arr, low, mid - 1, target);
    }

    public static int binarySearchRecursive(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        return binarySearchRange(arr, 0, arr.length - 1, target);
    }
}
