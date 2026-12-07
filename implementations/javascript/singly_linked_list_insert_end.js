class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function singlyLinkedListInsertEnd(initial = [], ops = []) {
  let head = null;
  let tail = null;
  for (const v of initial) {
    const node = new Node(v);
    if (!head) head = node;
    else tail.next = node;
    tail = node;
  }

  let lastValue = 0;
  let lastOpOk = true;
  for (const op of ops) {
    if (op.kind === 'insert-end') {
      const node = new Node(op.value);
      if (!head) head = node;
      else tail.next = node;
      tail = node;
      lastValue = op.value;
      lastOpOk = true;
    }
  }

  const values = [];
  let p = head;
  while (p !== null) {
    values.push(p.data);
    p = p.next;
  }
  return { values, lastValue, lastOpOk };
}
