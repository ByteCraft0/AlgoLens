class DNode {
  constructor(data, prev = null, next = null) {
    this.data = data;
    this.prev = prev;
    this.next = next;
  }
}

export function doublyLinkedListInsertion(initial = [], ops = []) {
  let head = null;
  let tail = null;
  let size = 0;
  for (const v of initial) {
    const node = new DNode(v, tail, null);
    if (!head) head = node;
    else tail.next = node;
    tail = node;
    size++;
  }

  let lastValue = 0;
  let lastOpOk = true;
  for (const op of ops) {
    let pos = op.position;
    if (op.kind === 'insert-beginning') pos = 0;
    else if (op.kind === 'insert-end') pos = size;
    else if (op.kind !== 'insert-position') continue;

    if (!Number.isInteger(pos) || pos < 0 || pos > size) {
      lastOpOk = false;
      continue;
    }
    const node = new DNode(op.value);
    if (size === 0) {
      head = node;
      tail = node;
    } else if (pos === 0) {
      node.next = head;
      head.prev = node;
      head = node;
    } else if (pos === size) {
      node.prev = tail;
      tail.next = node;
      tail = node;
    } else {
      let p = head;
      for (let k = 0; k < pos - 1; k++) p = p.next;
      const q = p.next;
      node.prev = p;
      node.next = q;
      p.next = node;
      q.prev = node;
    }
    size++;
    lastValue = op.value;
    lastOpOk = true;
  }

  const values = [];
  let p = head;
  while (p !== null) {
    values.push(p.data);
    p = p.next;
  }
  return { values, lastValue, lastOpOk };
}
