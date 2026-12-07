"""BST Searching."""


class _BstNode:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None


def _insert(root, key):
    if root is None:
        return _BstNode(key)
    curr = root
    while True:
        if key == curr.key:
            return root
        if key < curr.key:
            if curr.left is None:
                curr.left = _BstNode(key)
                return root
            curr = curr.left
        else:
            if curr.right is None:
                curr.right = _BstNode(key)
                return root
            curr = curr.right


def bst_searching(initial, target):
    root = None
    for v in initial:
        root = _insert(root, v)
    curr = root
    while curr is not None:
        if target == curr.key:
            return True
        curr = curr.left if target < curr.key else curr.right
    return False
