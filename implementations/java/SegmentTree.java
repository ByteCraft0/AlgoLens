import java.util.*;

public class SegmentTree {
    private static void build(long[] tree, int[] arr, int node, int l, int r) {
        if (l == r) { tree[node] = arr[l]; return; }
        int mid = l + (r - l) / 2;
        build(tree, arr, node * 2, l, mid);
        build(tree, arr, node * 2 + 1, mid + 1, r);
        tree[node] = tree[node * 2] + tree[node * 2 + 1];
    }

    private static void update(long[] tree, int node, int l, int r, int idx, int val) {
        if (l == r) { tree[node] = val; return; }
        int mid = l + (r - l) / 2;
        if (idx <= mid) update(tree, node * 2, l, mid, idx, val);
        else update(tree, node * 2 + 1, mid + 1, r, idx, val);
        tree[node] = tree[node * 2] + tree[node * 2 + 1];
    }

    private static long query(long[] tree, int node, int l, int r, int ql, int qr) {
        if (qr < l || r < ql) return 0L;
        if (ql <= l && r <= qr) return tree[node];
        int mid = l + (r - l) / 2;
        return query(tree, node * 2, l, mid, ql, qr) + query(tree, node * 2 + 1, mid + 1, r, ql, qr);
    }

    public static long[] segmentTree(int[] initial, int[] opKinds, int[] opArg1, int[] opArg2) {
        int n = initial.length;
        if (n == 0) return new long[]{opKinds.length == 0 ? 1L : 0L};
        long[] tree = new long[4 * n];
        build(tree, initial, 1, 0, n - 1);
        List<Long> queries = new ArrayList<>();
        long lastOk = 1L;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 6) {
                int l = opArg1[i], r = opArg2[i];
                if (l < 0 || r < l || r >= n) { lastOk = 0L; continue; }
                queries.add(query(tree, 1, 0, n - 1, l, r));
                lastOk = 1L;
            } else if (opKinds[i] == 7) {
                int idx = opArg1[i], val = opArg2[i];
                if (idx < 0 || idx >= n) { lastOk = 0L; continue; }
                update(tree, 1, 0, n - 1, idx, val);
                lastOk = 1L;
            }
        }
        long[] res = new long[queries.size() + 1];
        res[0] = lastOk;
        for (int i = 0; i < queries.size(); i++) res[i + 1] = queries.get(i);
        return res;
    }
}
