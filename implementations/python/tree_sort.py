class Node:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

def tree_sort(arr):
    if len(arr) <= 1:
        return arr
    root = None
    for val in arr:
        node = Node(val)
        if root is None:
            root = node
            continue
        curr = root
        while True:
            if val < curr.val:
                if curr.left is None:
                    curr.left = node; break
                curr = curr.left
            else:
                if curr.right is None:
                    curr.right = node; break
                curr = curr.right
    out = []
    def inorder(n):
        if n:
            inorder(n.left); out.append(n.val); inorder(n.right)
    inorder(root)
    arr[:] = out
    return arr
