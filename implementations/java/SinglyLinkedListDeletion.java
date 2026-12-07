import java.util.ArrayList;
import java.util.List;

public class SinglyLinkedListDeletion {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] singlyLinkedListDeletion(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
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
            if (size == 0) { lastOk = 0; continue; }
            int pos = -1;
            if (opKinds[i] == 6) pos = 0;
            else if (opKinds[i] == 7) pos = size - 1;
            else if (opKinds[i] == 8) pos = opPositions[i];
            else if (opKinds[i] == 9) {
                int idx = 0;
                for (Node p = head; p != null; p = p.next, idx++) {
                    if (p.data == opValues[i]) { pos = idx; break; }
                }
            } else continue;

            if (pos < 0 || pos >= size) { lastOk = 0; continue; }
            if (pos == 0) {
                lastValue = head.data;
                head = head.next;
                if (head == null) tail = null;
            } else {
                Node prev = head;
                for (int k = 0; k < pos - 1; k++) prev = prev.next;
                Node temp = prev.next;
                lastValue = temp.data;
                prev.next = temp.next;
                if (temp == tail) tail = prev;
            }
            size--;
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
