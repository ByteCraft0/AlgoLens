class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function linkedStack(ops = []) {
  let top = null;
  let lastValue = 0;
  let lastOpOk = true;

  for (const op of ops) {
    if (op.kind === 'push') {
      top = new Node(op.value, top);
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'pop') {
      if (!top) {
        lastOpOk = false;
        continue;
      }
      lastValue = top.data;
      top = top.next;
      lastOpOk = true;
    } else if (op.kind === 'peek') {
      if (!top) {
        lastOpOk = false;
        continue;
      }
      lastValue = top.data;
      lastOpOk = true;
    }
  }

  const values = [];
  let p = top;
  while (p !== null) {
    values.push(p.data);
    p = p.next;
  }
  return { values, lastValue, lastOpOk };
}
