import java.util.ArrayList;
import java.util.List;

public class LinkedStack {
    private static class Node {
        int data;
        Node next;
        Node(int data, Node next) { this.data = data; this.next = next; }
    }

    public static int[] linkedStack(int[] opKinds, int[] opValues) {
        if (opKinds == null || opValues == null) throw new IllegalArgumentException("Null input");
        Node top = null;
        int lastValue = 0;
        int lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 12) {
                top = new Node(opValues[i], top);
                lastValue = opValues[i];
                lastOk = 1;
            } else if (opKinds[i] == 13) {
                if (top == null) { lastOk = 0; continue; }
                lastValue = top.data;
                top = top.next;
                lastOk = 1;
            } else if (opKinds[i] == 14) {
                if (top == null) { lastOk = 0; continue; }
                lastValue = top.data;
                lastOk = 1;
            }
        }
        List<Integer> vals = new ArrayList<>();
        for (Node p = top; p != null; p = p.next) vals.add(p.data);
        int[] res = new int[2 + vals.size()];
        res[0] = lastOk;
        res[1] = lastValue;
        for (int i = 0; i < vals.size(); i++) res[2 + i] = vals.get(i);
        return res;
    }
}
