import java.util.*;

public class BstDeletion {
    private static class Node {
        int key;
        Node left, right;
        Node(int k) { key = k; }
    }

    private static Node insert(Node root, int key, boolean[] ok) {
        if (root == null) { ok[0] = true; return new Node(key); }
        if (key < root.key) root.left = insert(root.left, key, ok);
        else if (key > root.key) root.right = insert(root.right, key, ok);
        else ok[0] = false;
        return root;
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
        return root;
    }

    private static void inorder(Node n, List<Integer> out) {
        if (n == null) return;
        inorder(n.left, out);
        out.add(n.key);
        inorder(n.right, out);
    }

    public static int[] bstDeletion(int[] initial, int[] opKinds, int[] opValues) {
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
        int[] res = new int[vals.size() + 1];
        res[0] = lastOk;
        for (int i = 0; i < vals.size(); i++) res[i + 1] = vals.get(i);
        return res;
    }
}
