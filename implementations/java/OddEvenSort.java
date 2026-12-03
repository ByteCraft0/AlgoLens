public class OddEvenSort {
    public static void oddEvenSort(int[] arr) {
        boolean sorted = false;
        while (!sorted) {
            sorted = true;
            for (int i = 1; i <= arr.length - 2; i += 2) {
                if (arr[i] > arr[i + 1]) {
                    int t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t;
                    sorted = false;
                }
            }
            for (int i = 0; i <= arr.length - 2; i += 2) {
                if (arr[i] > arr[i + 1]) {
                    int t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t;
                    sorted = false;
                }
            }
        }
    }
}
