import java.util.*;

public class PriorityQueueDS {
    private static class Item {
        int value, priority;
        long seq;
        Item(int v, int p, long s) { value = v; priority = p; seq = s; }
    }

    private static boolean less(Item a, Item b) {
        if (a.priority != b.priority) return a.priority < b.priority;
        return a.seq < b.seq;
    }

    private static void siftUp(List<Item> h, int idx) {
        while (idx > 0) {
            int p = (idx - 1) / 2;
            if (less(h.get(idx), h.get(p))) { Collections.swap(h, idx, p); idx = p; }
            else break;
        }
    }

    private static void siftDown(List<Item> h, int idx) {
        int n = h.size();
        while (true) {
            int l = 2 * idx + 1, r = 2 * idx + 2, best = idx;
            if (l < n && less(h.get(l), h.get(best))) best = l;
            if (r < n && less(h.get(r), h.get(best))) best = r;
            if (best == idx) break;
            Collections.swap(h, idx, best);
            idx = best;
        }
    }

    public static int[] priorityQueue(int[] opKinds, int[] opValues, int[] opPriorities) {
        List<Item> h = new ArrayList<>();
        long seq = 1;
        int lastVal = 0, lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 1) {
                h.add(new Item(opValues[i], opPriorities[i], seq++));
                siftUp(h, h.size() - 1);
                lastVal = opValues[i]; lastOk = 1;
            } else if (opKinds[i] == 4) {
                if (h.isEmpty()) { lastOk = 0; continue; }
                lastVal = h.get(0).value;
                Item back = h.remove(h.size() - 1);
                if (!h.isEmpty()) { h.set(0, back); siftDown(h, 0); }
                lastOk = 1;
            } else if (opKinds[i] == 5) {
                if (h.isEmpty()) { lastOk = 0; continue; }
                lastVal = h.get(0).value; lastOk = 1;
            }
        }
        int[] res = new int[h.size() + 2];
        res[0] = lastOk; res[1] = lastVal;
        for (int i = 0; i < h.size(); i++) res[i + 2] = h.get(i).value;
        return res;
    }
}
