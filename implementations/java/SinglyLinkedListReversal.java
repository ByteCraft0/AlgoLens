import java.util.ArrayList;
import java.util.List;

public class SinglyLinkedListReversal {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] singlyLinkedListReversal(int[] initial) {
        if (initial == null) throw new IllegalArgumentException("Input must not be null");
        Node head = null, tail = null;
        for (int v : initial) {
            Node node = new Node(v);
            if (head == null) head = node;
            else tail.next = node;
            tail = node;
        }
        Node prev = null, curr = head;
        while (curr != null) {
            Node next = curr.next;
            curr.next = prev;
            prev = curr;
            curr = next;
        }
        head = prev;
        List<Integer> out = new ArrayList<>();
        for (Node p = head; p != null; p = p.next) out.add(p.data);
        int[] res = new int[out.size()];
        for (int i = 0; i < out.size(); i++) res[i] = out.get(i);
        return res;
    }
}
