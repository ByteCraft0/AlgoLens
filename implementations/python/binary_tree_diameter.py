"""O(n) Binary Tree Diameter in edges."""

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


def binary_tree_diameter(tokens):
    root = _build_tree(tokens)
    best = [0]

    def dfs(node):
        if node is None:
            return -1
        lh = dfs(node.left)
        rh = dfs(node.right)
        best[0] = max(best[0], lh + rh + 2)
        return 1 + max(lh, rh)

    dfs(root)
    return best[0]
