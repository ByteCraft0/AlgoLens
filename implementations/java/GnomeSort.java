public class GnomeSort {
    public static void gnomeSort(int[] arr) {
        int index = 0;
        while (index < arr.length) {
            if (index == 0 || arr[index] >= arr[index - 1]) {
                index++;
            } else {
                int t = arr[index]; arr[index] = arr[index - 1]; arr[index - 1] = t;
                index--;
            }
        }
    }
}
