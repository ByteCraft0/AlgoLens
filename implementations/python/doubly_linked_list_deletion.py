class _DNode:
    def __init__(self, data, prev=None, nxt=None):
        self.data = data
        self.prev = prev
        self.next = nxt


def doubly_linked_list_deletion(initial, ops):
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
        if size == 0:
            last_op_ok = False
            continue
        kind = op.get("kind")
        pos = -1
        if kind == "delete-beginning":
            pos = 0
        elif kind == "delete-end":
            pos = size - 1
        elif kind == "delete-position":
            pos = op.get("position", -1)
        elif kind == "delete-value":
            p = head
            idx = 0
            while p is not None:
                if p.data == op.get("value"):
                    pos = idx
                    break
                p = p.next
                idx += 1
        else:
            continue

        if pos < 0 or pos >= size:
            last_op_ok = False
            continue

        temp = head
        for _ in range(pos):
            temp = temp.next
        if temp.prev is not None:
            temp.prev.next = temp.next
        else:
            head = temp.next
        if temp.next is not None:
            temp.next.prev = temp.prev
        else:
            tail = temp.prev
        last_value = temp.data
        size -= 1
        last_op_ok = True

    values = []
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
