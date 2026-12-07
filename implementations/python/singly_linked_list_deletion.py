class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def singly_linked_list_deletion(initial, ops):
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

        if pos == 0:
            last_value = head.data
            head = head.next
            if head is None:
                tail = None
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
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
