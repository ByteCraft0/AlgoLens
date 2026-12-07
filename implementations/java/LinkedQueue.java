import java.util.ArrayList;
import java.util.List;

public class LinkedQueue {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] linkedQueue(int[] opKinds, int[] opValues) {
        if (opKinds == null || opValues == null) throw new IllegalArgumentException("Null input");
        Node front = null, rear = null;
        int lastValue = 0, lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 15) {
                Node node = new Node(opValues[i]);
                if (front == null) { front = node; rear = node; }
                else { rear.next = node; rear = node; }
                lastValue = opValues[i];
                lastOk = 1;
            } else if (opKinds[i] == 16) {
                if (front == null) { lastOk = 0; continue; }
                lastValue = front.data;
                front = front.next;
                if (front == null) rear = null;
                lastOk = 1;
            } else if (opKinds[i] == 14) {
                if (front == null) { lastOk = 0; continue; }
                lastValue = front.data;
                lastOk = 1;
            }
        }
        List<Integer> vals = new ArrayList<>();
        for (Node p = front; p != null; p = p.next) vals.add(p.data);
        int[] res = new int[2 + vals.size()];
        res[0] = lastOk;
        res[1] = lastValue;
        for (int i = 0; i < vals.size(); i++) res[2 + i] = vals.get(i);
        return res;
    }
}
