class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function linkedQueue(ops = []) {
  let front = null;
  let rear = null;
  let lastValue = 0;
  let lastOpOk = true;

  for (const op of ops) {
    if (op.kind === 'enqueue') {
      const node = new Node(op.value);
      if (!front) {
        front = node;
        rear = node;
      } else {
        rear.next = node;
        rear = node;
      }
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'dequeue') {
      if (!front) {
        lastOpOk = false;
        continue;
      }
      lastValue = front.data;
      front = front.next;
      if (!front) rear = null;
      lastOpOk = true;
    } else if (op.kind === 'peek') {
      if (!front) {
        lastOpOk = false;
        continue;
      }
      lastValue = front.data;
      lastOpOk = true;
    }
  }

  const values = [];
  let p = front;
  while (p !== null) {
    values.push(p.data);
    p = p.next;
  }
  return { values, lastValue, lastOpOk };
}
