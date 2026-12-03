public class DutchNationalFlag {
    public static void dutchNationalFlag(int[] arr) {
        if (arr == null) return;
        int low = 0, mid = 0, high = arr.length - 1;
        while (mid <= high) {
            if (arr[mid] == 0) {
                int tmp = arr[low];
                arr[low] = arr[mid];
                arr[mid] = tmp;
                low++;
                mid++;
            } else if (arr[mid] == 1) {
                mid++;
            } else {
                int tmp = arr[mid];
                arr[mid] = arr[high];
                arr[high] = tmp;
                high--;
            }
        }
    }
}
