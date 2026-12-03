public class ReverseArray {
    public static void reverseArray(int[] arr) {
        if (arr == null || arr.length <= 1) return;
        int left = 0;
        int right = arr.length - 1;
        while (left < right) {
            int tmp = arr[left];
            arr[left] = arr[right];
            arr[right] = tmp;
            left++;
            right--;
        }
    }
}
