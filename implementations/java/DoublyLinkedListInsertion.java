import java.util.ArrayList;
import java.util.List;

public class DoublyLinkedListInsertion {
    private static class DNode {
        int data;
        DNode prev, next;
        DNode(int data) { this.data = data; }
    }

    public static int[] doublyLinkedListInsertion(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
        if (initial == null || opKinds == null || opValues == null || opPositions == null) {
            throw new IllegalArgumentException("Null input");
        }
        DNode head = null, tail = null;
        int size = 0;
        for (int v : initial) {
            DNode node = new DNode(v);
            node.prev = tail;
            if (head == null) head = node;
            else tail.next = node;
            tail = node;
            size++;
        }
        int lastValue = 0;
        int lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            int pos = opPositions[i];
            if (opKinds[i] == 3) pos = 0;
            else if (opKinds[i] == 4) pos = size;
            else if (opKinds[i] != 5) continue;

            if (pos < 0 || pos > size) { lastOk = 0; continue; }
            DNode node = new DNode(opValues[i]);
            if (size == 0) {
                head = node; tail = node;
            } else if (pos == 0) {
                node.next = head;
                head.prev = node;
                head = node;
            } else if (pos == size) {
                node.prev = tail;
                tail.next = node;
                tail = node;
            } else {
                DNode p = head;
                for (int k = 0; k < pos - 1; k++) p = p.next;
                DNode q = p.next;
                node.prev = p;
                node.next = q;
                p.next = node;
                q.prev = node;
            }
            size++;
            lastValue = opValues[i];
            lastOk = 1;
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
