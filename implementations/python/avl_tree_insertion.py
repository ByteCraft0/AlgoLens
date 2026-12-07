"""AVL Tree Insertion with LL, RR, LR, RL rotations."""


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
    t2 = x.right
    x.right = y
    y.left = t2
    _update(y)
    _update(x)
    return x


def _rot_left(x):
    y = x.right
    t2 = y.left
    y.left = x
    x.right = t2
    _update(x)
    _update(y)
    return y


def _insert(root, key):
    if root is None:
        return _AvlNode(key), True
    if key < root.key:
        root.left, ok = _insert(root.left, key)
    elif key > root.key:
        root.right, ok = _insert(root.right, key)
    else:
        return root, False

    _update(root)
    b = _bf(root)
    if b > 1 and key < root.left.key:
        return _rot_right(root), ok
    if b < -1 and key > root.right.key:
        return _rot_left(root), ok
    if b > 1 and key > root.left.key:
        root.left = _rot_left(root.left)
        return _rot_right(root), ok
    if b < -1 and key < root.right.key:
        root.right = _rot_right(root.right)
        return _rot_left(root), ok
    return root, ok


def _inorder(n, out):
    if n is None:
        return
    _inorder(n.left, out)
    out.append(n.key)
    _inorder(n.right, out)


def avl_tree_insertion(initial, ops):
    root = None
    last_ok = True
    for v in initial:
        root, _ = _insert(root, v)
    for op in ops:
        if op[0] == "insert":
            root, last_ok = _insert(root, op[1])
    out = []
    _inorder(root, out)
    return {"values": out, "height": _h(root), "last_op_ok": last_ok}
