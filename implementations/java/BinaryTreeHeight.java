import java.util.*;

public class BinaryTreeHeight {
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

    private static int heightEdges(Node n) {
        if (n == null) return -1;
        return 1 + Math.max(heightEdges(n.left), heightEdges(n.right));
    }

    public static int binaryTreeHeight(int[] tokens, boolean[] isNull) {
        return heightEdges(buildTree(tokens, isNull));
    }
}
