import java.util.*;

public class MinHeap {
    private static void siftUp(List<Integer> h, int idx) {
        while (idx > 0) {
            int p = (idx - 1) / 2;
            if (h.get(idx) < h.get(p)) {
                Collections.swap(h, idx, p);
                idx = p;
            } else break;
        }
    }

    private static void siftDown(List<Integer> h, int idx) {
        int n = h.size();
        while (true) {
            int l = 2 * idx + 1, r = 2 * idx + 2, best = idx;
            if (l < n && h.get(l) < h.get(best)) best = l;
            if (r < n && h.get(r) < h.get(best)) best = r;
            if (best == idx) break;
            Collections.swap(h, idx, best);
            idx = best;
        }
    }

    public static int[] minHeap(int[] initial, int[] opKinds, int[] opValues) {
        List<Integer> h = new ArrayList<>();
        for (int v : initial) h.add(v);
        for (int i = h.size() / 2 - 1; i >= 0; i--) siftDown(h, i);
        int lastVal = 0, lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 1) {
                h.add(opValues[i]);
                siftUp(h, h.size() - 1);
                lastVal = opValues[i]; lastOk = 1;
            } else if (opKinds[i] == 4) {
                if (h.isEmpty()) { lastOk = 0; continue; }
                lastVal = h.get(0);
                int back = h.remove(h.size() - 1);
                if (!h.isEmpty()) { h.set(0, back); siftDown(h, 0); }
                lastOk = 1;
            } else if (opKinds[i] == 5) {
                if (h.isEmpty()) { lastOk = 0; continue; }
                lastVal = h.get(0); lastOk = 1;
            }
        }
        int[] res = new int[h.size() + 2];
        res[0] = lastOk; res[1] = lastVal;
        for (int i = 0; i < h.size(); i++) res[i + 2] = h.get(i);
        return res;
    }
}
