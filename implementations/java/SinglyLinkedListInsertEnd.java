import java.util.ArrayList;
import java.util.List;

public class SinglyLinkedListInsertEnd {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] singlyLinkedListInsertEnd(int[] initial, int[] opKinds, int[] opValues) {
        if (initial == null || opKinds == null || opValues == null) throw new IllegalArgumentException("Null input");
        Node head = null, tail = null;
        for (int v : initial) {
            Node node = new Node(v);
            if (head == null) head = node;
            else tail.next = node;
            tail = node;
        }
        int lastValue = 0;
        int lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 4) {
                Node node = new Node(opValues[i]);
                if (head == null) head = node;
                else tail.next = node;
                tail = node;
                lastValue = opValues[i];
                lastOk = 1;
            }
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
