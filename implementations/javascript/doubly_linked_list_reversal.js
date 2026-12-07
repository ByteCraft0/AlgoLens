class DNode {
  constructor(data, prev = null, next = null) {
    this.data = data;
    this.prev = prev;
    this.next = next;
  }
}

export function doublyLinkedListReversal(initial = []) {
  let head = null;
  let tail = null;
  for (const v of initial) {
    const node = new DNode(v, tail, null);
    if (!head) head = node;
    else tail.next = node;
    tail = node;
  }

  let curr = head;
  while (curr !== null) {
    const temp = curr.next;
    curr.next = curr.prev;
    curr.prev = temp;
    curr = temp;
  }
  const oldHead = head;
  head = tail;
  tail = oldHead;

  const values = [];
  let p = head;
  while (p !== null) {
    values.push(p.data);
    p = p.next;
  }
  return { values };
}
