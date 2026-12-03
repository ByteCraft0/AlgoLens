public class CombSort {
    public static void combSort(int[] arr) {
        int n = arr.length, gap = n;
        boolean swapped = true;
        while (gap != 1 || swapped) {
            gap = (gap * 10) / 13;
            if (gap < 1) gap = 1;
            swapped = false;
            for (int i = 0; i + gap < n; i++) {
                if (arr[i] > arr[i + gap]) {
                    int t = arr[i]; arr[i] = arr[i + gap]; arr[i + gap] = t;
                    swapped = true;
                }
            }
        }
    }
}
