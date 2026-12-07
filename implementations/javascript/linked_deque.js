class DNode {
  constructor(data, prev = null, next = null) {
    this.data = data;
    this.prev = prev;
    this.next = next;
  }
}

export function linkedDeque(ops = []) {
  let head = null;
  let tail = null;
  let size = 0;
  let lastValue = 0;
  let lastOpOk = true;

  for (const op of ops) {
    if (op.kind === 'insert-front' || op.kind === 'insert-rear') {
      const node = new DNode(op.value);
      if (size === 0) {
        head = node;
        tail = node;
      } else if (op.kind === 'insert-front') {
        node.next = head;
        head.prev = node;
        head = node;
      } else {
        node.prev = tail;
        tail.next = node;
        tail = node;
      }
      size++;
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'delete-front' || op.kind === 'delete-rear') {
      if (size === 0) {
        lastOpOk = false;
        continue;
      }
      const isFront = op.kind === 'delete-front';
      const target = isFront ? head : tail;
      lastValue = target.data;
      if (size === 1) {
        head = null;
        tail = null;
      } else if (isFront) {
        head = head.next;
        head.prev = null;
      } else {
        tail = tail.prev;
        tail.next = null;
      }
      size--;
      lastOpOk = true;
    } else if (op.kind === 'peek-front' || op.kind === 'peek-rear') {
      if (size === 0) {
        lastOpOk = false;
        continue;
      }
      lastValue = op.kind === 'peek-front' ? head.data : tail.data;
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
