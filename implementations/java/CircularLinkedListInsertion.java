import java.util.ArrayList;
import java.util.List;

public class CircularLinkedListInsertion {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] circularLinkedListInsertion(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
        if (initial == null || opKinds == null || opValues == null || opPositions == null) {
            throw new IllegalArgumentException("Null input");
        }
        Node head = null, tail = null;
        int size = 0;
        for (int v : initial) {
            Node node = new Node(v);
            if (head == null) { head = node; tail = node; node.next = node; }
            else { tail.next = node; tail = node; tail.next = head; }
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
            Node node = new Node(opValues[i]);
            if (size == 0) {
                head = node; tail = node; node.next = node;
            } else if (pos == 0) {
                node.next = head; head = node; tail.next = head;
            } else if (pos == size) {
                tail.next = node; tail = node; tail.next = head;
            } else {
                Node prev = head;
                for (int k = 0; k < pos - 1; k++) prev = prev.next;
                node.next = prev.next;
                prev.next = node;
            }
            size++;
            lastValue = opValues[i];
            lastOk = 1;
        }
        List<Integer> vals = new ArrayList<>();
        if (head != null) {
            Node p = head;
            for (int i = 0; i < size; i++) {
                vals.add(p.data);
                p = p.next;
            }
        }
        int[] res = new int[2 + vals.size()];
        res[0] = lastOk;
        res[1] = lastValue;
        for (int i = 0; i < vals.size(); i++) res[2 + i] = vals.get(i);
        return res;
    }
}
