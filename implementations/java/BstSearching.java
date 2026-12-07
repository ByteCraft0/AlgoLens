public class BstSearching {
    private static class Node {
        int key;
        Node left, right;
        Node(int k) { key = k; }
    }

    private static Node insert(Node root, int key) {
        if (root == null) return new Node(key);
        Node curr = root;
        while (true) {
            if (key == curr.key) return root;
            if (key < curr.key) {
                if (curr.left == null) { curr.left = new Node(key); return root; }
                curr = curr.left;
            } else {
                if (curr.right == null) { curr.right = new Node(key); return root; }
                curr = curr.right;
            }
        }
    }

    public static boolean bstSearching(int[] initial, int target) {
        Node root = null;
        for (int v : initial) root = insert(root, v);
        Node curr = root;
        while (curr != null) {
            if (target == curr.key) return true;
            curr = target < curr.key ? curr.left : curr.right;
        }
        return false;
    }
}
