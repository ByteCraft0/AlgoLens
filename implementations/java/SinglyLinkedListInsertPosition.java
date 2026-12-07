import java.util.ArrayList;
import java.util.List;

public class SinglyLinkedListInsertPosition {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] singlyLinkedListInsertPosition(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
        if (initial == null || opKinds == null || opValues == null || opPositions == null) {
            throw new IllegalArgumentException("Null input");
        }
        Node head = null, tail = null;
        int size = 0;
        for (int v : initial) {
            Node node = new Node(v);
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

            if (pos < 0 || pos > size) {
                lastOk = 0;
                continue;
            }
            Node node = new Node(opValues[i]);
            if (pos == 0) {
                node.next = head;
                head = node;
                if (tail == null) tail = node;
            } else {
                Node prev = head;
                for (int k = 0; k < pos - 1; k++) prev = prev.next;
                node.next = prev.next;
                prev.next = node;
                if (node.next == null) tail = node;
            }
            size++;
            lastValue = opValues[i];
            lastOk = 1;
        }
        List<Integer> vals = new ArrayList<>();
        for (Node p = head; p != null; p = p.next) vals.add(p.data);
        int[] res = new int[2 + vals.size()];
        res[0] = lastOk;
        res[1] = lastValue;
        for (int i = 0; i < vals.size(); i++) res[2 + i] = vals.get(i);
        return res;
    }
}
