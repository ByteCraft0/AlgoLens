import java.util.*;

public class BinaryTreeDiameter {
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

    private static int dfs(Node n, int[] best) {
        if (n == null) return -1;
        int lh = dfs(n.left, best);
        int rh = dfs(n.right, best);
        best[0] = Math.max(best[0], lh + rh + 2);
        return 1 + Math.max(lh, rh);
    }

    public static int binaryTreeDiameter(int[] tokens, boolean[] isNull) {
        int[] best = new int[]{0};
        dfs(buildTree(tokens, isNull), best);
        return best[0];
    }
}
