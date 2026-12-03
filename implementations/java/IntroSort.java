public class IntroSort {
    static void insertionSortRange(int[] arr, int low, int high) {
        for (int i = low + 1; i <= high; i++) {
            int key = arr[i], j = i - 1;
            while (j >= low && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
            arr[j + 1] = key;
        }
    }

    static void heapify(int[] arr, int offset, int heapSize, int i) {
        int largest = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < heapSize && arr[offset + l] > arr[offset + largest]) largest = l;
        if (r < heapSize && arr[offset + r] > arr[offset + largest]) largest = r;
        if (largest != i) {
            int tmp = arr[offset + i]; arr[offset + i] = arr[offset + largest]; arr[offset + largest] = tmp;
            heapify(arr, offset, heapSize, largest);
        }
    }

    static void heapSortRange(int[] arr, int low, int high) {
        int len = high - low + 1;
        for (int i = len / 2 - 1; i >= 0; i--) heapify(arr, low, len, i);
        for (int i = len - 1; i > 0; i--) {
            int tmp = arr[low]; arr[low] = arr[low + i]; arr[low + i] = tmp;
            heapify(arr, low, i, 0);
        }
    }

    static void util(int[] arr, int low, int high, int limit) {
        if (low >= high) return;
        if (high - low + 1 <= 4) { insertionSortRange(arr, low, high); return; }
        if (limit == 0) { heapSortRange(arr, low, high); return; }
        int pivot = arr[high], i = low - 1;
        for (int j = low; j < high; j++) {
            if (arr[j] <= pivot) {
                i++; int tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
            }
        }
        int tmp = arr[i + 1]; arr[i + 1] = arr[high]; arr[high] = tmp;
        int pi = i + 1;
        util(arr, low, pi - 1, limit - 1);
        util(arr, pi + 1, high, limit - 1);
    }

    public static void introSort(int[] arr) {
        int n = arr.length;
        if (n <= 1) return;
        int depthLimit = 2 * (31 - Integer.numberOfLeadingZeros(n));
        util(arr, 0, n - 1, depthLimit);
    }
}
