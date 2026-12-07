class _DNode:
    def __init__(self, data, prev=None, nxt=None):
        self.data = data
        self.prev = prev
        self.next = nxt


def doubly_linked_list_insertion(initial, ops):
    head = None
    tail = None
    size = 0
    for v in initial:
        node = _DNode(v, tail, None)
        if head is None:
            head = node
        else:
            tail.next = node
        tail = node
        size += 1

    last_value = 0
    last_op_ok = True
    for op in ops:
        kind = op.get("kind")
        if kind == "insert-beginning":
            pos = 0
        elif kind == "insert-end":
            pos = size
        elif kind == "insert-position":
            pos = op.get("position", -1)
        else:
            continue

        if pos < 0 or pos > size:
            last_op_ok = False
            continue

        node = _DNode(op["value"])
        if size == 0:
            head = node
            tail = node
        elif pos == 0:
            node.next = head
            head.prev = node
            head = node
        elif pos == size:
            node.prev = tail
            tail.next = node
            tail = node
        else:
            p = head
            for _ in range(pos - 1):
                p = p.next
            q = p.next
            node.prev = p
            node.next = q
            p.next = node
            q.prev = node
        size += 1
        last_value = op["value"]
        last_op_ok = True

    values = []
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
