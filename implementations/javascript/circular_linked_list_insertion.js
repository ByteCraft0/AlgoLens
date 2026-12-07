class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function circularLinkedListInsertion(initial = [], ops = []) {
  let head = null;
  let tail = null;
  let size = 0;
  for (const v of initial) {
    const node = new Node(v);
    if (!head) {
      head = node;
      tail = node;
      node.next = node;
    } else {
      tail.next = node;
      tail = node;
      tail.next = head;
    }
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
    if (size === 0) {
      head = node;
      tail = node;
      node.next = node;
    } else if (pos === 0) {
      node.next = head;
      head = node;
      tail.next = head;
    } else if (pos === size) {
      tail.next = node;
      tail = node;
      tail.next = head;
    } else {
      let prev = head;
      for (let k = 0; k < pos - 1; k++) prev = prev.next;
      node.next = prev.next;
      prev.next = node;
    }
    size++;
    lastValue = op.value;
    lastOpOk = true;
  }

  const values = [];
  if (head) {
    let p = head;
    for (let i = 0; i < size; i++) {
      values.push(p.data);
      p = p.next;
    }
  }
  return { values, lastValue, lastOpOk };
}
