"""BST Insertion with unique-key policy."""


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


def _inorder(node, out):
    if node is None:
        return
    _inorder(node.left, out)
    out.append(node.key)
    _inorder(node.right, out)


def bst_insertion(initial, ops):
    root = None
    for v in initial:
        root, _ = _insert(root, v)
    last_ok = True
    for op in ops:
        if op[0] == "insert":
            root, last_ok = _insert(root, op[1])
    out = []
    _inorder(root, out)
    return {"values": out, "last_op_ok": last_ok}
