"""Red-Black Tree Insertion and Balancing."""

RED = 0
BLACK = 1


class _RbNode:
    def __init__(self, key, color=RED, parent=None):
        self.key = key
        self.color = color
        self.left = None
        self.right = None
        self.parent = parent


def _rot_left(root_ref, x):
    y = x.right
    x.right = y.left
    if y.left is not None:
        y.left.parent = x
    y.parent = x.parent
    if x.parent is None:
        root_ref[0] = y
    elif x is x.parent.left:
        x.parent.left = y
    else:
        x.parent.right = y
    y.left = x
    x.parent = y


def _rot_right(root_ref, y):
    x = y.left
    y.left = x.right
    if x.right is not None:
        x.right.parent = y
    x.parent = y.parent
    if y.parent is None:
        root_ref[0] = x
    elif y is y.parent.left:
        y.parent.left = x
    else:
        y.parent.right = x
    x.right = y
    y.parent = x


def _insert(root_ref, key):
    curr = root_ref[0]
    parent = None
    while curr is not None:
        parent = curr
        if key == curr.key:
            return False
        curr = curr.left if key < curr.key else curr.right
    z = _RbNode(key, RED, parent)
    if parent is None:
        root_ref[0] = z
    elif key < parent.key:
        parent.left = z
    else:
        parent.right = z

    while z is not root_ref[0] and z.parent.color == RED:
        p = z.parent
        g = p.parent
        if p is g.left:
            u = g.right
            if u is not None and u.color == RED:
                p.color = BLACK
                u.color = BLACK
                g.color = RED
                z = g
            else:
                if z is p.right:
                    z = p
                    _rot_left(root_ref, z)
                    p = z.parent
                p.color = BLACK
                g.color = RED
                _rot_right(root_ref, g)
        else:
            u = g.left
            if u is not None and u.color == RED:
                p.color = BLACK
                u.color = BLACK
                g.color = RED
                z = g
            else:
                if z is p.left:
                    z = p
                    _rot_right(root_ref, z)
                    p = z.parent
                p.color = BLACK
                g.color = RED
                _rot_left(root_ref, g)
    root_ref[0].color = BLACK
    return True


def _inorder(n, out):
    if n is None:
        return
    _inorder(n.left, out)
    out.append(n.key)
    _inorder(n.right, out)


def red_black_tree_insertion(initial, ops):
    root_ref = [None]
    last_ok = True
    for v in initial:
        _insert(root_ref, v)
    for op in ops:
        if op[0] == "insert":
            last_ok = _insert(root_ref, op[1])
    out = []
    _inorder(root_ref[0], out)
    return {"values": out, "last_op_ok": last_ok}
