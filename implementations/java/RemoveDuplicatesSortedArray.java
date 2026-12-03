public class RemoveDuplicatesSortedArray {
    public static int removeDuplicatesSortedArray(int[] arr) {
        if (arr == null || arr.length == 0) return 0;
        int slow = 0;
        for (int fast = 1; fast < arr.length; fast++) {
            if (arr[fast] != arr[slow]) {
                slow++;
                arr[slow] = arr[fast];
            }
        }
        return slow + 1;
    }
}
