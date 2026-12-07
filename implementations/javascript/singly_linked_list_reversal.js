class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function singlyLinkedListReversal(initial = []) {
  let head = null;
  let tail = null;
  for (const v of initial) {
    const node = new Node(v);
    if (!head) head = node;
    else tail.next = node;
    tail = node;
  }

  let prev = null;
  let curr = head;
  while (curr !== null) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  head = prev;

  const values = [];
  let p = head;
  while (p !== null) {
    values.push(p.data);
    p = p.next;
  }
  return { values };
}
