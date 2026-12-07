class DNode {
  constructor(data, prev = null, next = null) {
    this.data = data;
    this.prev = prev;
    this.next = next;
  }
}

export function doublyLinkedListTraversal(initial = [], backward = false) {
  let head = null;
  let tail = null;
  for (const v of initial) {
    const node = new DNode(v, tail, null);
    if (!head) head = node;
    else tail.next = node;
    tail = node;
  }

  const values = [];
  let p = backward ? tail : head;
  while (p !== null) {
    values.push(p.data);
    p = backward ? p.prev : p.next;
  }
  return { values };
}
