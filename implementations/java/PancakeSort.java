public class PancakeSort {
    private static void flip(int[] arr, int k) {
        int left = 0, right = k;
        while (left < right) {
            int t = arr[left]; arr[left] = arr[right]; arr[right] = t;
            left++; right--;
        }
    }
    public static void pancakeSort(int[] arr) {
        for (int currSize = arr.length; currSize > 1; currSize--) {
            int maxIdx = 0;
            for (int i = 1; i < currSize; i++) if (arr[i] > arr[maxIdx]) maxIdx = i;
            if (maxIdx != currSize - 1) {
                if (maxIdx > 0) flip(arr, maxIdx);
                flip(arr, currSize - 1);
            }
        }
    }
}
