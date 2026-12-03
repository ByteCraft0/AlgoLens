public class MergeTwoSortedArrays {
    public static int[] mergeTwoSortedArrays(int[] a, int[] b) {
        int nA = a == null ? 0 : a.length;
        int nB = b == null ? 0 : b.length;
        int[] out = new int[nA + nB];
        int i = 0, j = 0, k = 0;
        while (i < nA && j < nB) {
            if (a[i] <= b[j]) {
                out[k++] = a[i++];
            } else {
                out[k++] = b[j++];
            }
        }
        while (i < nA) out[k++] = a[i++];
        while (j < nB) out[k++] = b[j++];
        return out;
    }
}
