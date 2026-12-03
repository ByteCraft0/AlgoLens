public class BitonicSort {
    private static void cas(int[] arr, int i, int j, boolean dir) {
        if ((dir && arr[i] > arr[j]) || (!dir && arr[i] < arr[j])) {
            int t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
    }
    private static void merge(int[] arr, int low, int cnt, boolean dir) {
        if (cnt > 1) {
            int k = cnt / 2;
            for (int i = low; i < low + k; i++) cas(arr, i, i + k, dir);
            merge(arr, low, k, dir);
            merge(arr, low + k, k, dir);
        }
    }
    public static void bitonicSort(int[] arr, int low, int cnt, boolean dir) {
        if (cnt > 1) {
            int k = cnt / 2;
            bitonicSort(arr, low, k, true);
            bitonicSort(arr, low + k, k, false);
            merge(arr, low, cnt, dir);
        }
    }
}
