class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def linked_queue(ops):
    front = None
    rear = None
    last_value = 0
    last_op_ok = True

    for op in ops:
        kind = op.get("kind")
        if kind == "enqueue":
            node = _Node(op["value"])
            if front is None:
                front = node
                rear = node
            else:
                rear.next = node
                rear = node
            last_value = op["value"]
            last_op_ok = True
        elif kind == "dequeue":
            if front is None:
                last_op_ok = False
                continue
            last_value = front.data
            front = front.next
            if front is None:
                rear = None
            last_op_ok = True
        elif kind == "peek":
            if front is None:
                last_op_ok = False
                continue
            last_value = front.data
            last_op_ok = True

    values = []
    p = front
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
