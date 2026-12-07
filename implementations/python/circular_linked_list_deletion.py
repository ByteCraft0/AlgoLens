class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def circular_linked_list_deletion(initial, ops):
    head = None
    tail = None
    size = 0
    for v in initial:
        node = _Node(v)
        if head is None:
            head = node
            tail = node
            node.next = node
        else:
            tail.next = node
            tail = node
            tail.next = head
        size += 1

    last_value = 0
    last_op_ok = True
    for op in ops:
        if size == 0:
            last_op_ok = False
            continue
        kind = op.get("kind")
        if kind == "delete-beginning":
            pos = 0
        elif kind == "delete-end":
            pos = size - 1
        elif kind == "delete-position":
            pos = op.get("position", -1)
        else:
            continue

        if pos < 0 or pos >= size:
            last_op_ok = False
            continue

        if size == 1:
            last_value = head.data
            head = None
            tail = None
        elif pos == 0:
            last_value = head.data
            head = head.next
            tail.next = head
        else:
            prev = head
            for _ in range(pos - 1):
                prev = prev.next
            temp = prev.next
            last_value = temp.data
            prev.next = temp.next
            if temp is tail:
                tail = prev
        size -= 1
        last_op_ok = True

    values = []
    if head is not None:
        p = head
        for _ in range(size):
            values.append(p.data)
            p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
