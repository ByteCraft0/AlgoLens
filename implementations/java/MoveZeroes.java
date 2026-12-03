public class MoveZeroes {
    public static void moveZeroes(int[] arr) {
        if (arr == null || arr.length <= 1) return;
        int write = 0;
        for (int read = 0; read < arr.length; read++) {
            if (arr[read] != 0) {
                arr[write] = arr[read];
                write++;
            }
        }
        while (write < arr.length) {
            arr[write] = 0;
            write++;
        }
    }
}
