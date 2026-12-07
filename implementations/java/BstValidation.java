import java.util.*;

public class BstValidation {
    private static class Node {
        int key;
        Node left, right;
        Node(int k) { key = k; }
    }

    private static Node buildTree(int[] tokens, boolean[] isNull) {
        if (tokens.length == 0 || (isNull.length > 0 && isNull[0])) return null;
        Node root = new Node(tokens[0]);
        Queue<Node> q = new ArrayDeque<>();
        q.add(root);
        int idx = 1;
        while (!q.isEmpty() && idx < tokens.length) {
            Node p = q.poll();
            if (idx < tokens.length) {
                if (isNull.length == 0 || !isNull[idx]) {
                    p.left = new Node(tokens[idx]);
                    q.add(p.left);
                }
                idx++;
            }
            if (idx < tokens.length) {
                if (isNull.length == 0 || !isNull[idx]) {
                    p.right = new Node(tokens[idx]);
                    q.add(p.right);
                }
                idx++;
            }
        }
        return root;
    }

    private static boolean check(Node n, long minV, long maxV) {
        if (n == null) return true;
        long v = n.key;
        if (v <= minV || v >= maxV) return false;
        return check(n.left, minV, v) && check(n.right, v, maxV);
    }

    public static boolean bstValidation(int[] tokens, boolean[] isNull) {
        return check(buildTree(tokens, isNull), (long) Integer.MIN_VALUE - 1L, (long) Integer.MAX_VALUE + 1L);
    }
}
