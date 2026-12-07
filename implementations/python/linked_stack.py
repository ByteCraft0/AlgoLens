class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def linked_stack(ops):
    top = None
    last_value = 0
    last_op_ok = True

    for op in ops:
        kind = op.get("kind")
        if kind == "push":
            top = _Node(op["value"], top)
            last_value = op["value"]
            last_op_ok = True
        elif kind == "pop":
            if top is None:
                last_op_ok = False
                continue
            last_value = top.data
            top = top.next
            last_op_ok = True
        elif kind == "peek":
            if top is None:
                last_op_ok = False
                continue
            last_value = top.data
            last_op_ok = True

    values = []
    p = top
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
