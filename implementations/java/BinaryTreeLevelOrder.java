import java.util.*;

public class BinaryTreeLevelOrder {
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

    public static int[] binaryTreeLevelOrder(int[] tokens, boolean[] isNull) {
        Node root = buildTree(tokens, isNull);
        if (root == null) return new int[0];
        List<Integer> out = new ArrayList<>();
        Queue<Node> q = new ArrayDeque<>();
        q.add(root);
        while (!q.isEmpty()) {
            Node curr = q.poll();
            out.add(curr.key);
            if (curr.left != null) q.add(curr.left);
            if (curr.right != null) q.add(curr.right);
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
