class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function singlyLinkedListTraversal(initial = []) {
  let head = null;
  let tail = null;
  for (const v of initial) {
    const node = new Node(v);
    if (!head) head = node;
    else tail.next = node;
    tail = node;
  }

  const values = [];
  let p = head;
  while (p !== null) {
    values.push(p.data);
    p = p.next;
  }
  return { values };
}
