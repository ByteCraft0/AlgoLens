class _DNode:
    def __init__(self, data, prev=None, nxt=None):
        self.data = data
        self.prev = prev
        self.next = nxt


def linked_deque(ops):
    head = None
    tail = None
    size = 0
    last_value = 0
    last_op_ok = True

    for op in ops:
        kind = op.get("kind")
        if kind in ("insert-front", "insert-rear"):
            node = _DNode(op["value"])
            if size == 0:
                head = node
                tail = node
            elif kind == "insert-front":
                node.next = head
                head.prev = node
                head = node
            else:
                node.prev = tail
                tail.next = node
                tail = node
            size += 1
            last_value = op["value"]
            last_op_ok = True
        elif kind in ("delete-front", "delete-rear"):
            if size == 0:
                last_op_ok = False
                continue
            is_front = kind == "delete-front"
            target = head if is_front else tail
            last_value = target.data
            if size == 1:
                head = None
                tail = None
            elif is_front:
                head = head.next
                head.prev = None
            else:
                tail = tail.prev
                tail.next = None
            size -= 1
            last_op_ok = True
        elif kind in ("peek-front", "peek-rear"):
            if size == 0:
                last_op_ok = False
                continue
            last_value = head.data if kind == "peek-front" else tail.data
            last_op_ok = True

    values = []
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
