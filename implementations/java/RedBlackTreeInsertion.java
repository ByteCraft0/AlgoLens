import java.util.*;

public class RedBlackTreeInsertion {
    private static final int RED = 0, BLACK = 1;

    private static class Node {
        int key, color = RED;
        Node left, right, parent;
        Node(int k, Node p) { key = k; parent = p; }
    }

    private static void rotLeft(Node[] rootRef, Node x) {
        Node y = x.right;
        x.right = y.left;
        if (y.left != null) y.left.parent = x;
        y.parent = x.parent;
        if (x.parent == null) rootRef[0] = y;
        else if (x == x.parent.left) x.parent.left = y;
        else x.parent.right = y;
        y.left = x;
        x.parent = y;
    }

    private static void rotRight(Node[] rootRef, Node y) {
        Node x = y.left;
        y.left = x.right;
        if (x.right != null) x.right.parent = y;
        x.parent = y.parent;
        if (y.parent == null) rootRef[0] = x;
        else if (y == y.parent.left) y.parent.left = x;
        else y.parent.right = x;
        x.right = y;
        y.parent = x;
    }

    private static boolean insert(Node[] rootRef, int key) {
        Node curr = rootRef[0], parent = null;
        while (curr != null) {
            parent = curr;
            if (key == curr.key) return false;
            curr = key < curr.key ? curr.left : curr.right;
        }
        Node z = new Node(key, parent);
        if (parent == null) rootRef[0] = z;
        else if (key < parent.key) parent.left = z;
        else parent.right = z;

        while (z != rootRef[0] && z.parent.color == RED) {
            Node p = z.parent, g = p.parent;
            if (p == g.left) {
                Node u = g.right;
                if (u != null && u.color == RED) {
                    p.color = BLACK; u.color = BLACK; g.color = RED; z = g;
                } else {
                    if (z == p.right) { z = p; rotLeft(rootRef, z); p = z.parent; }
                    p.color = BLACK; g.color = RED; rotRight(rootRef, g);
                }
            } else {
                Node u = g.left;
                if (u != null && u.color == RED) {
                    p.color = BLACK; u.color = BLACK; g.color = RED; z = g;
                } else {
                    if (z == p.left) { z = p; rotRight(rootRef, z); p = z.parent; }
                    p.color = BLACK; g.color = RED; rotLeft(rootRef, g);
                }
            }
        }
        rootRef[0].color = BLACK;
        return true;
    }

    private static void inorder(Node n, List<Integer> out) {
        if (n == null) return;
        inorder(n.left, out);
        out.add(n.key);
        inorder(n.right, out);
    }

    public static int[] redBlackTreeInsertion(int[] initial, int[] opKinds, int[] opValues) {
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
