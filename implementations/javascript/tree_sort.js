export function treeSort(arr) {
    if (arr.length <= 1) return arr;
    let root = null;
    for (const val of arr) {
        const node = { val, left: null, right: null };
        if (!root) { root = node; continue; }
        let curr = root;
        while (curr) {
            if (val < curr.val) {
                if (!curr.left) { curr.left = node; break; }
                curr = curr.left;
            } else {
                if (!curr.right) { curr.right = node; break; }
                curr = curr.right;
            }
        }
    }
    let idx = 0;
    (function inorder(node) {
        if (!node) return;
        inorder(node.left);
        arr[idx++] = node.val;
        inorder(node.right);
    })(root);
    return arr;
}
