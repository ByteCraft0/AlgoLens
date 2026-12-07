class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def singly_linked_list_insert_end(initial, ops):
    head = None
    tail = None
    for v in initial:
        node = _Node(v)
        if head is None:
            head = node
        else:
            tail.next = node
        tail = node

    last_value = 0
    last_op_ok = True
    for op in ops:
        if op.get("kind") == "insert-end":
            node = _Node(op["value"])
            if head is None:
                head = node
            else:
                tail.next = node
            tail = node
            last_value = op["value"]
            last_op_ok = True

    values = []
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
