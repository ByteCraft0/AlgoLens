import java.util.*;

public class AvlTreeDeletion {
    private static class Node {
        int key, height;
        Node left, right;
        Node(int k) { key = k; height = 0; }
    }

    private static int h(Node n) { return n == null ? -1 : n.height; }
    private static void upd(Node n) { n.height = 1 + Math.max(h(n.left), h(n.right)); }
    private static int bf(Node n) { return n == null ? 0 : h(n.left) - h(n.right); }

    private static Node rotRight(Node y) {
        Node x = y.left; y.left = x.right; x.right = y;
        upd(y); upd(x); return x;
    }

    private static Node rotLeft(Node x) {
        Node y = x.right; x.right = y.left; y.left = x;
        upd(x); upd(y); return y;
    }

    private static Node rebalance(Node root) {
        upd(root);
        int b = bf(root);
        if (b > 1 && bf(root.left) >= 0) return rotRight(root);
        if (b > 1 && bf(root.left) < 0) { root.left = rotLeft(root.left); return rotRight(root); }
        if (b < -1 && bf(root.right) <= 0) return rotLeft(root);
        if (b < -1 && bf(root.right) > 0) { root.right = rotRight(root.right); return rotLeft(root); }
        return root;
    }

    private static Node insert(Node root, int key, boolean[] ok) {
        if (root == null) { ok[0] = true; return new Node(key); }
        if (key < root.key) root.left = insert(root.left, key, ok);
        else if (key > root.key) root.right = insert(root.right, key, ok);
        else { ok[0] = false; return root; }
        return rebalance(root);
    }

    private static Node delete(Node root, int key, boolean[] ok) {
        if (root == null) { ok[0] = false; return null; }
        if (key < root.key) root.left = delete(root.left, key, ok);
        else if (key > root.key) root.right = delete(root.right, key, ok);
        else {
            ok[0] = true;
            if (root.left == null) return root.right;
            if (root.right == null) return root.left;
            Node succ = root.right;
            while (succ.left != null) succ = succ.left;
            root.key = succ.key;
            root.right = delete(root.right, succ.key, new boolean[1]);
        }
        return rebalance(root);
    }

    private static void inorder(Node n, List<Integer> out) {
        if (n == null) return;
        inorder(n.left, out);
        out.add(n.key);
        inorder(n.right, out);
    }

    public static int[] avlTreeDeletion(int[] initial, int[] opKinds, int[] opValues) {
        Node root = null;
        boolean[] ok = new boolean[]{true};
        for (int v : initial) root = insert(root, v, ok);
        int lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 1) { root = insert(root, opValues[i], ok); lastOk = ok[0] ? 1 : 0; }
            else if (opKinds[i] == 2) { root = delete(root, opValues[i], ok); lastOk = ok[0] ? 1 : 0; }
        }
        List<Integer> vals = new ArrayList<>();
        inorder(root, vals);
        int[] res = new int[vals.size() + 2];
        res[0] = lastOk;
        res[1] = h(root);
        for (int i = 0; i < vals.size(); i++) res[i + 2] = vals.get(i);
        return res;
    }
}
