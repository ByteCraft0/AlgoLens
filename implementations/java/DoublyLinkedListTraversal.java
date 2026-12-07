import java.util.ArrayList;
import java.util.List;

public class DoublyLinkedListTraversal {
    private static class DNode {
        int data;
        DNode prev, next;
        DNode(int data) { this.data = data; }
    }

    public static int[] doublyLinkedListTraversal(int[] initial, boolean backward) {
        if (initial == null) throw new IllegalArgumentException("Input must not be null");
        DNode head = null, tail = null;
        for (int v : initial) {
            DNode node = new DNode(v);
            node.prev = tail;
            if (head == null) head = node;
            else tail.next = node;
            tail = node;
        }
        List<Integer> out = new ArrayList<>();
        for (DNode p = backward ? tail : head; p != null; p = backward ? p.prev : p.next) {
            out.add(p.data);
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < out.size(); i++) res[i] = out.get(i);
        return res;
    }
}
