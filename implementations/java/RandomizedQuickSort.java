import java.util.Random;

public class RandomizedQuickSort {
    public static void sort(int[] arr, int low, int high, Random rng) {
        if (low < high) {
            int r = low + rng.nextInt(high - low + 1);
            int tmp = arr[r]; arr[r] = arr[high]; arr[high] = tmp;
            int pivot = arr[high], i = low - 1;
            for (int j = low; j < high; j++) {
                if (arr[j] <= pivot) {
                    i++;
                    int t = arr[i]; arr[i] = arr[j]; arr[j] = t;
                }
            }
            int t = arr[i + 1]; arr[i + 1] = arr[high]; arr[high] = t;
            int pi = i + 1;
            sort(arr, low, pi - 1, rng);
            sort(arr, pi + 1, high, rng);
        }
    }
}
