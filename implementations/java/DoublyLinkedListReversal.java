import java.util.ArrayList;
import java.util.List;

public class DoublyLinkedListReversal {
    private static class DNode {
        int data;
        DNode prev, next;
        DNode(int data) { this.data = data; }
    }

    public static int[] doublyLinkedListReversal(int[] initial) {
        if (initial == null) throw new IllegalArgumentException("Input must not be null");
        DNode head = null, tail = null;
        for (int v : initial) {
            DNode node = new DNode(v);
            node.prev = tail;
            if (head == null) head = node;
            else tail.next = node;
            tail = node;
        }
        DNode curr = head;
        while (curr != null) {
            DNode temp = curr.next;
            curr.next = curr.prev;
            curr.prev = temp;
            curr = temp;
        }
        DNode oldHead = head;
        head = tail;
        tail = oldHead;

        List<Integer> out = new ArrayList<>();
        for (DNode p = head; p != null; p = p.next) out.add(p.data);
        int[] res = new int[out.size()];
        for (int i = 0; i < out.size(); i++) res[i] = out.get(i);
        return res;
    }
}
