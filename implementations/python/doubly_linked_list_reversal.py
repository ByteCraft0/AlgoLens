class _DNode:
    def __init__(self, data, prev=None, nxt=None):
        self.data = data
        self.prev = prev
        self.next = nxt


def doubly_linked_list_reversal(initial):
    head = None
    tail = None
    for v in initial:
        node = _DNode(v, tail, None)
        if head is None:
            head = node
        else:
            tail.next = node
        tail = node

    curr = head
    while curr is not None:
        temp = curr.next
        curr.next = curr.prev
        curr.prev = temp
        curr = temp
    head, tail = tail, head

    values = []
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values}
