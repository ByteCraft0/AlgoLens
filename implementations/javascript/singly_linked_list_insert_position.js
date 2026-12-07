class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function singlyLinkedListInsertPosition(initial = [], ops = []) {
  let head = null;
  let tail = null;
  let size = 0;
  for (const v of initial) {
    const node = new Node(v);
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
    const node = new Node(op.value);
    if (pos === 0) {
      node.next = head;
      head = node;
      if (!tail) tail = node;
    } else {
      let prev = head;
      for (let k = 0; k < pos - 1; k++) prev = prev.next;
      node.next = prev.next;
      prev.next = node;
      if (!node.next) tail = node;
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
