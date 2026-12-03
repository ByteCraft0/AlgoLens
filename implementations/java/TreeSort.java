public class TreeSort {
    static class Node {
        int val; Node left, right;
        Node(int v) { val = v; }
    }
    private static int idx;
    private static void inorder(Node node, int[] arr) {
        if (node == null) return;
        inorder(node.left, arr);
        arr[idx++] = node.val;
        inorder(node.right, arr);
    }
    public static void treeSort(int[] arr) {
        if (arr.length <= 1) return;
        Node root = null;
        for (int v : arr) {
            Node fresh = new Node(v);
            if (root == null) { root = fresh; continue; }
            Node curr = root;
            while (true) {
                if (v < curr.val) {
                    if (curr.left == null) { curr.left = fresh; break; }
                    curr = curr.left;
                } else {
                    if (curr.right == null) { curr.right = fresh; break; }
                    curr = curr.right;
                }
            }
        }
        idx = 0;
        inorder(root, arr);
    }
}
