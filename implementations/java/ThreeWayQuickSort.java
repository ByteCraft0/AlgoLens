public class ThreeWayQuickSort {
    public static void sort(int[] arr, int low, int high) {
        if (low >= high) return;
        int pivot = arr[low], lt = low, gt = high, i = low + 1;
        while (i <= gt) {
            if (arr[i] < pivot) {
                int t = arr[lt]; arr[lt] = arr[i]; arr[i] = t;
                lt++; i++;
            } else if (arr[i] > pivot) {
                int t = arr[i]; arr[i] = arr[gt]; arr[gt] = t;
                gt--;
            } else {
                i++;
            }
        }
        sort(arr, low, lt - 1);
        sort(arr, gt + 1, high);
    }
}
