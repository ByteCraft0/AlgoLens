"""BST Deletion (leaf, one child, two children via inorder successor)."""


class _BstNode:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None


def _insert(root, key):
    if root is None:
        return _BstNode(key), True
    curr = root
    while True:
        if key == curr.key:
            return root, False
        if key < curr.key:
            if curr.left is None:
                curr.left = _BstNode(key)
                return root, True
            curr = curr.left
        else:
            if curr.right is None:
                curr.right = _BstNode(key)
                return root, True
            curr = curr.right


def _delete(root, key):
    if root is None:
        return None, False
    if key < root.key:
        root.left, ok = _delete(root.left, key)
        return root, ok
    if key > root.key:
        root.right, ok = _delete(root.right, key)
        return root, ok
    if root.left is None:
        return root.right, True
    if root.right is None:
        return root.left, True
    succ = root.right
    while succ.left is not None:
        succ = succ.left
    root.key = succ.key
    root.right, _ = _delete(root.right, succ.key)
    return root, True


def _inorder(node, out):
    if node is None:
        return
    _inorder(node.left, out)
    out.append(node.key)
    _inorder(node.right, out)


def bst_deletion(initial, ops):
    root = None
    for v in initial:
        root, _ = _insert(root, v)
    last_ok = True
    for op in ops:
        if op[0] == "insert":
            root, last_ok = _insert(root, op[1])
        elif op[0] == "delete":
            root, last_ok = _delete(root, op[1])
    out = []
    _inorder(root, out)
    return {"values": out, "last_op_ok": last_ok}
