public class FloydCycleDetection {
    private static class Node {
        int data;
        Node next;
        Node(int data) { this.data = data; }
    }

    public static int[] floydCycleDetection(int[] values, int cycleEntryIndex) {
        if (values == null) throw new IllegalArgumentException("Input must not be null");
        if (values.length == 0) return new int[]{0, -1, 0};
        if (cycleEntryIndex >= values.length) throw new IllegalArgumentException("Invalid cycle entry index");

        Node[] pool = new Node[values.length];
        for (int i = 0; i < values.length; i++) {
            pool[i] = new Node(values[i]);
            if (i > 0) pool[i - 1].next = pool[i];
        }
        if (cycleEntryIndex >= 0) pool[values.length - 1].next = pool[cycleEntryIndex];

        Node head = pool[0];
        Node slow = head, fast = head;
        boolean met = false;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) { met = true; break; }
        }
        if (!met) return new int[]{0, -1, 0};

        Node entry = head;
        int entryPos = 0;
        while (entry != slow) {
            entry = entry.next;
            slow = slow.next;
            entryPos++;
        }
        int cycleLength = 1;
        for (Node w = entry.next; w != entry; w = w.next) cycleLength++;
        return new int[]{1, entryPos, cycleLength};
    }
}
