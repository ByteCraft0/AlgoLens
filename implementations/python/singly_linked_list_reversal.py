class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def singly_linked_list_reversal(initial):
    head = None
    tail = None
    for v in initial:
        node = _Node(v)
        if head is None:
            head = node
        else:
            tail.next = node
        tail = node

    prev = None
    curr = head
    while curr is not None:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    head = prev

    values = []
    p = head
    while p is not None:
        values.append(p.data)
        p = p.next
    return {"values": values}
