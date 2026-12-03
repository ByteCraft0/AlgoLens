public class RadixSort {
    public static void radixSort(int[] arr) {
        if (arr.length <= 1) return;
        int maxVal = arr[0];
        for (int v : arr) if (v > maxVal) maxVal = v;
        final int base = 10;
        for (long exp = 1; maxVal / exp > 0; exp *= base) {
            int[] count = new int[base];
            int[] output = new int[arr.length];
            for (int v : arr) count[(int)((v / exp) % base)]++;
            for (int d = 1; d < base; d++) count[d] += count[d - 1];
            for (int i = arr.length - 1; i >= 0; i--) {
                int digit = (int)((arr[i] / exp) % base);
                output[count[digit] - 1] = arr[i];
                count[digit]--;
            }
            System.arraycopy(output, 0, arr, 0, arr.length);
        }
    }
}
