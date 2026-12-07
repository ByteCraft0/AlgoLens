class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def singly_linked_list_insert_position(initial, ops):
    head = None
    tail = None
    size = 0
    for v in initial:
        node = _Node(v)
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

        node = _Node(op["value"])
        if pos == 0:
            node.next = head
            head = node
            if tail is None:
                tail = node
        else:
            prev = head
            for _ in range(pos - 1):
                prev = prev.next
            node.next = prev.next
            prev.next = node
            if node.next is None:
                tail = node
        size += 1
        last_value = op["value"]
        last_op_ok = True

    values = []
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
