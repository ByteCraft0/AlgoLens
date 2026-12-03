public class InterpolationSearch {
    public static int interpolationSearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int low = 0;
        int high = arr.length - 1;

        while (low <= high && target >= arr[low] && target <= arr[high]) {
            if (arr[low] == arr[high]) {
                return arr[low] == target ? low : -1;
            }
            double ratio = ((double) target - (double) arr[low]) / ((double) arr[high] - (double) arr[low]);
            int pos = low + (int) (ratio * (high - low));
            if (pos < low) pos = low;
            if (pos > high) pos = high;

            if (arr[pos] == target) return pos;
            if (arr[pos] < target) low = pos + 1;
            else high = pos - 1;
        }
        return -1;
    }
}
