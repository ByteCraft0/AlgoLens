class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function circularLinkedListDeletion(initial = [], ops = []) {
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
    if (size === 0) {
      lastOpOk = false;
      continue;
    }
    let pos = -1;
    if (op.kind === 'delete-beginning') pos = 0;
    else if (op.kind === 'delete-end') pos = size - 1;
    else if (op.kind === 'delete-position') pos = op.position;
    else continue;

    if (!Number.isInteger(pos) || pos < 0 || pos >= size) {
      lastOpOk = false;
      continue;
    }
    if (size === 1) {
      lastValue = head.data;
      head = null;
      tail = null;
    } else if (pos === 0) {
      lastValue = head.data;
      head = head.next;
      tail.next = head;
    } else {
      let prev = head;
      for (let k = 0; k < pos - 1; k++) prev = prev.next;
      const temp = prev.next;
      lastValue = temp.data;
      prev.next = temp.next;
      if (temp === tail) tail = prev;
    }
    size--;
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
