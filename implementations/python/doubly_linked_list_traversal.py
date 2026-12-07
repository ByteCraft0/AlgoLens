class _DNode:
    def __init__(self, data, prev=None, nxt=None):
        self.data = data
        self.prev = prev
        self.next = nxt


def doubly_linked_list_traversal(initial, backward=False):
    head = None
    tail = None
    for v in initial:
        node = _DNode(v, tail, None)
        if head is None:
            head = node
        else:
            tail.next = node
        tail = node

    values = []
    p = tail if backward else head
    while p is not None:
        values.append(p.data)
        p = p.prev if backward else p.next
    return {"values": values}
