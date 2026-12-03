public class EducationalTimSort {
    static int computeMinRun(int n) {
        int r = 0;
        while (n >= 6) { r |= (n & 1); n >>= 1; }
        return n + r;
    }

    static void mergeRuns(int[] arr, int s1, int l1, int l2) {
        int[] left = new int[l1];
        System.arraycopy(arr, s1, left, 0, l1);
        int i = 0, j = s1 + l1, end2 = j + l2, k = s1;
        while (i < l1 && j < end2) arr[k++] = (left[i] <= arr[j]) ? left[i++] : arr[j++];
        while (i < l1) arr[k++] = left[i++];
    }

    public static void timSort(int[] arr) {
        int n = arr.length;
        if (n <= 1) return;
        int minRun = computeMinRun(n);
        int[][] stack = new int[n][2];
        int top = 0;
        for (int lo = 0; lo < n; ) {
            int hi = lo + 1;
            if (hi < n && arr[hi] < arr[lo]) {
                while (hi < n && arr[hi] < arr[hi - 1]) hi++;
                for (int a = lo, b = hi - 1; a < b; a++, b--) {
                    int t = arr[a]; arr[a] = arr[b]; arr[b] = t;
                }
            } else {
                while (hi < n && arr[hi] >= arr[hi - 1]) hi++;
            }
            int target = Math.min(minRun, n - lo);
            if (hi - lo < target) {
                for (int i = hi; i < lo + target; i++) {
                    int key = arr[i], j = i - 1;
                    while (j >= lo && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
                    arr[j + 1] = key;
                }
                hi = lo + target;
            }
            stack[top][0] = lo; stack[top][1] = hi - lo; top++; lo = hi;
            while (top > 1) {
                int k = top - 2;
                if ((k > 0 && stack[k - 1][1] <= stack[k][1] + stack[k + 1][1]) || stack[k][1] <= stack[k + 1][1]) {
                    if (k > 0 && stack[k - 1][1] < stack[k + 1][1]) k--;
                    mergeRuns(arr, stack[k][0], stack[k][1], stack[k + 1][1]);
                    stack[k][1] += stack[k + 1][1];
                    if (k + 1 < top - 1) stack[k + 1] = stack[k + 2];
                    top--;
                } else break;
            }
        }
        while (top > 1) {
            int k = top - 2;
            if (k > 0 && stack[k - 1][1] < stack[k + 1][1]) k--;
            mergeRuns(arr, stack[k][0], stack[k][1], stack[k + 1][1]);
            stack[k][1] += stack[k + 1][1];
            if (k + 1 < top - 1) stack[k + 1] = stack[k + 2];
            top--;
        }
    }
}
