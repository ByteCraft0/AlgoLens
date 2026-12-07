import java.util.ArrayList;
import java.util.List;

public class LinkedDeque {
    private static class DNode {
        int data;
        DNode prev, next;
        DNode(int data) { this.data = data; }
    }

    public static int[] linkedDeque(int[] opKinds, int[] opValues) {
        if (opKinds == null || opValues == null) throw new IllegalArgumentException("Null input");
        DNode head = null, tail = null;
        int size = 0, lastValue = 0, lastOk = 1;

        for (int i = 0; i < opKinds.length; i++) {
            int k = opKinds[i];
            if (k == 17 || k == 18) {
                DNode node = new DNode(opValues[i]);
                if (size == 0) { head = node; tail = node; }
                else if (k == 17) { node.next = head; head.prev = node; head = node; }
                else { node.prev = tail; tail.next = node; tail = node; }
                size++;
                lastValue = opValues[i];
                lastOk = 1;
            } else if (k == 19 || k == 20) {
                if (size == 0) { lastOk = 0; continue; }
                boolean isFront = (k == 19);
                DNode target = isFront ? head : tail;
                lastValue = target.data;
                if (size == 1) { head = null; tail = null; }
                else if (isFront) { head = head.next; head.prev = null; }
                else { tail = tail.prev; tail.next = null; }
                size--;
                lastOk = 1;
            } else if (k == 21 || k == 22) {
                if (size == 0) { lastOk = 0; continue; }
                lastValue = (k == 21) ? head.data : tail.data;
                lastOk = 1;
            }
        }
        List<Integer> vals = new ArrayList<>();
        for (DNode p = head; p != null; p = p.next) vals.add(p.data);
        int[] res = new int[2 + vals.size()];
        res[0] = lastOk;
        res[1] = lastValue;
        for (int i = 0; i < vals.size(); i++) res[2 + i] = vals.get(i);
        return res;
    }
}
