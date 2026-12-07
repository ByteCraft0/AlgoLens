import java.util.*;

public class BstInsertion {
    private static class Node {
        int key;
        Node left, right;
        Node(int k) { key = k; }
    }

    private static boolean insert(Node[] rootRef, int key) {
        if (rootRef[0] == null) { rootRef[0] = new Node(key); return true; }
        Node curr = rootRef[0];
        while (true) {
            if (key == curr.key) return false;
            if (key < curr.key) {
                if (curr.left == null) { curr.left = new Node(key); return true; }
                curr = curr.left;
            } else {
                if (curr.right == null) { curr.right = new Node(key); return true; }
                curr = curr.right;
            }
        }
    }

    private static void inorder(Node n, List<Integer> out) {
        if (n == null) return;
        inorder(n.left, out);
        out.add(n.key);
        inorder(n.right, out);
    }

    public static int[] bstInsertion(int[] initial, int[] opKinds, int[] opValues) {
        Node[] rootRef = new Node[1];
        for (int v : initial) insert(rootRef, v);
        int lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 1) lastOk = insert(rootRef, opValues[i]) ? 1 : 0;
        }
        List<Integer> vals = new ArrayList<>();
        inorder(rootRef[0], vals);
        int[] res = new int[vals.size() + 1];
        res[0] = lastOk;
        for (int i = 0; i < vals.size(); i++) res[i + 1] = vals.get(i);
        return res;
    }
}
