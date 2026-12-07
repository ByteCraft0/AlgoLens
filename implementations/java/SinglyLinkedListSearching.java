public class SinglyLinkedListSearching {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] singlyLinkedListSearching(int[] initial, int target) {
        if (initial == null) throw new IllegalArgumentException("Input must not be null");
        Node head = null, tail = null;
        for (int v : initial) {
            Node node = new Node(v);
            if (head == null) head = node;
            else tail.next = node;
            tail = node;
        }
        int idx = 0;
        for (Node p = head; p != null; p = p.next, idx++) {
            if (p.data == target) return new int[]{1, idx};
        }
        return new int[]{0, -1};
    }
}
