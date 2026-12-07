"""AVL Tree Deletion with cascading rebalancing."""


class _AvlNode:
    def __init__(self, key):
        self.key = key
        self.height = 0
        self.left = None
        self.right = None


def _h(n):
    return n.height if n is not None else -1


def _update(n):
    n.height = 1 + max(_h(n.left), _h(n.right))


def _bf(n):
    return _h(n.left) - _h(n.right) if n is not None else 0


def _rot_right(y):
    x = y.left
    y.left = x.right
    x.right = y
    _update(y)
    _update(x)
    return x


def _rot_left(x):
    y = x.right
    x.right = y.left
    y.left = x
    _update(x)
    _update(y)
    return y


def _rebalance(root):
    _update(root)
    b = _bf(root)
    if b > 1 and _bf(root.left) >= 0:
        return _rot_right(root)
    if b > 1 and _bf(root.left) < 0:
        root.left = _rot_left(root.left)
        return _rot_right(root)
    if b < -1 and _bf(root.right) <= 0:
        return _rot_left(root)
    if b < -1 and _bf(root.right) > 0:
        root.right = _rot_right(root.right)
        return _rot_left(root)
    return root


def _insert(root, key):
    if root is None:
        return _AvlNode(key), True
    if key < root.key:
        root.left, ok = _insert(root.left, key)
    elif key > root.key:
        root.right, ok = _insert(root.right, key)
    else:
        return root, False
    return _rebalance(root), ok


def _delete(root, key):
    if root is None:
        return None, False
    if key < root.key:
        root.left, ok = _delete(root.left, key)
    elif key > root.key:
        root.right, ok = _delete(root.right, key)
    else:
        ok = True
        if root.left is None:
            return root.right, True
        if root.right is None:
            return root.left, True
        succ = root.right
        while succ.left is not None:
            succ = succ.left
        root.key = succ.key
        root.right, _ = _delete(root.right, succ.key)
    return _rebalance(root), ok


def _inorder(n, out):
    if n is None:
        return
    _inorder(n.left, out)
    out.append(n.key)
    _inorder(n.right, out)


def avl_tree_deletion(initial, ops):
    root = None
    last_ok = True
    for v in initial:
        root, _ = _insert(root, v)
    for op in ops:
        if op[0] == "insert":
            root, last_ok = _insert(root, op[1])
        elif op[0] == "delete":
            root, last_ok = _delete(root, op[1])
    out = []
    _inorder(root, out)
    return {"values": out, "height": _h(root), "last_op_ok": last_ok}
