public class RemoveElement {
    public static int removeElement(int[] arr, int targetVal) {
        if (arr == null) return 0;
        int write = 0;
        for (int read = 0; read < arr.length; read++) {
            if (arr[read] != targetVal) {
                arr[write] = arr[read];
                write++;
            }
        }
        return write;
    }
}
