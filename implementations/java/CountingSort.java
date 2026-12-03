public class CountingSort {
    public static void countingSort(int[] arr) {
        if (arr.length <= 1) return;
        int minVal = arr[0], maxVal = arr[0];
        for (int v : arr) {
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
        }
        int range = maxVal - minVal + 1;
        int[] count = new int[range];
        int[] output = new int[arr.length];

        for (int v : arr) count[v - minVal]++;
        for (int i = 1; i < range; i++) count[i] += count[i - 1];
        for (int i = arr.length - 1; i >= 0; i--) {
            int key = arr[i] - minVal;
            output[count[key] - 1] = arr[i];
            count[key]--;
        }
        System.arraycopy(output, 0, arr, 0, arr.length);
    }
}
