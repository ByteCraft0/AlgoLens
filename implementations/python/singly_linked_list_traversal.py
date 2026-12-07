class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def singly_linked_list_traversal(initial):
    head = None
    tail = None
    for v in initial:
        node = _Node(v)
        if head is None:
            head = node
        else:
            tail.next = node
        tail = node

    values = []
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values}
