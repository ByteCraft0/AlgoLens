class DNode {
  constructor(data, prev = null, next = null) {
    this.data = data;
    this.prev = prev;
    this.next = next;
  }
}

export function doublyLinkedListDeletion(initial = [], ops = []) {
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
    if (size === 0) {
      lastOpOk = false;
      continue;
    }
    let pos = -1;
    if (op.kind === 'delete-beginning') pos = 0;
    else if (op.kind === 'delete-end') pos = size - 1;
    else if (op.kind === 'delete-position') pos = op.position;
    else if (op.kind === 'delete-value') {
      let p = head;
      let idx = 0;
      while (p !== null) {
        if (p.data === op.value) {
          pos = idx;
          break;
        }
        p = p.next;
        idx++;
      }
    } else continue;

    if (!Number.isInteger(pos) || pos < 0 || pos >= size) {
      lastOpOk = false;
      continue;
    }
    let temp = head;
    for (let k = 0; k < pos; k++) temp = temp.next;
    if (temp.prev) temp.prev.next = temp.next;
    else head = temp.next;
    if (temp.next) temp.next.prev = temp.prev;
    else tail = temp.prev;
    lastValue = temp.data;
    size--;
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
