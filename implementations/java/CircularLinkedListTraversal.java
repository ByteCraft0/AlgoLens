public class CircularLinkedListTraversal {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] circularLinkedListTraversal(int[] initial) {
        if (initial == null) throw new IllegalArgumentException("Input must not be null");
        Node head = null, tail = null;
        for (int v : initial) {
            Node node = new Node(v);
            if (head == null) { head = node; tail = node; node.next = node; }
            else { tail.next = node; tail = node; tail.next = head; }
        }
        int[] res = new int[initial.length];
        if (head != null) {
            Node p = head;
            for (int i = 0; i < initial.length; i++) {
                res[i] = p.data;
                p = p.next;
            }
        }
        return res;
    }
}
