"""BST Validation using complete subtree [min, max] bounds."""

from collections import deque


class _BtNode:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None


def _build_tree(tokens):
    if not tokens or tokens[0] is None:
        return None
    root = _BtNode(tokens[0])
    q = deque([root])
    idx = 1
    while q and idx < len(tokens):
        p = q.popleft()
        if idx < len(tokens):
            if tokens[idx] is not None:
                p.left = _BtNode(tokens[idx])
                q.append(p.left)
            idx += 1
        if idx < len(tokens):
            if tokens[idx] is not None:
                p.right = _BtNode(tokens[idx])
                q.append(p.right)
            idx += 1
    return root


def bst_validation(tokens):
    root = _build_tree(tokens)

    def check(node, lo, hi):
        if node is None:
            return True
        if lo is not None and node.key <= lo:
            return False
        if hi is not None and node.key >= hi:
            return False
        return check(node.left, lo, node.key) and check(node.right, node.key, hi)

    return check(root, None, None)
