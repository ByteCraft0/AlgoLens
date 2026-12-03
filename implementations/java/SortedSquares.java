public class SortedSquares {
    public static long[] sortedSquares(int[] arr) {
        if (arr == null) return new long[0];
        int n = arr.length;
        long[] out = new long[n];
        int left = 0;
        int right = n - 1;
        int writePos = n - 1;
        while (left <= right) {
            long lSq = (long) arr[left] * (long) arr[left];
            long rSq = (long) arr[right] * (long) arr[right];
            if (lSq > rSq) {
                out[writePos--] = lSq;
                left++;
            } else {
                out[writePos--] = rSq;
                right--;
            }
        }
        return out;
    }
}
