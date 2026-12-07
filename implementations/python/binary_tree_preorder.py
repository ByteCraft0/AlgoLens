"""Preorder Traversal (Root -> Left -> Right) on a level-order binary tree."""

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


def binary_tree_preorder(tokens):
    root = _build_tree(tokens)
    out = []

    def dfs(node):
        if node is None:
            return
        out.append(node.key)
        dfs(node.left)
        dfs(node.right)

    dfs(root)
    return out
