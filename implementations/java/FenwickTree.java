import java.util.*;

public class FenwickTree {
    private static void add(long[] bit, int n, int idx0, long delta) {
        int i = idx0 + 1;
        while (i <= n) {
            bit[i] += delta;
            i += i & -i;
        }
    }

    private static long prefix(long[] bit, int idx0) {
        long s = 0L;
        int i = idx0 + 1;
        while (i > 0) {
            s += bit[i];
            i -= i & -i;
        }
        return s;
    }

    public static long[] fenwickTree(int[] initial, int[] opKinds, int[] opArg1, int[] opArg2) {
        int n = initial.length;
        if (n == 0) return new long[]{opKinds.length == 0 ? 1L : 0L};
        long[] bit = new long[n + 1];
        for (int i = 0; i < n; i++) add(bit, n, i, initial[i]);
        List<Long> queries = new ArrayList<>();
        long lastOk = 1L;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 8) {
                int idx = opArg1[i];
                if (idx < 0 || idx >= n) { lastOk = 0L; continue; }
                queries.add(prefix(bit, idx));
                lastOk = 1L;
            } else if (opKinds[i] == 6) {
                int l = opArg1[i], r = opArg2[i];
                if (l < 0 || r < l || r >= n) { lastOk = 0L; continue; }
                queries.add(prefix(bit, r) - (l > 0 ? prefix(bit, l - 1) : 0L));
                lastOk = 1L;
            } else if (opKinds[i] == 7) {
                int idx = opArg1[i], delta = opArg2[i];
                if (idx < 0 || idx >= n) { lastOk = 0L; continue; }
                add(bit, n, idx, delta);
                lastOk = 1L;
            }
        }
        long[] res = new long[queries.size() + 1];
        res[0] = lastOk;
        for (int i = 0; i < queries.size(); i++) res[i + 1] = queries.get(i);
        return res;
    }
}
