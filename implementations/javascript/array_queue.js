export function arrayQueue(capacity, ops = []) {
  if (!Number.isInteger(capacity) || capacity <= 0 || capacity > 1000000) {
    throw new RangeError('Invalid queue capacity');
  }
  const buf = new Array(capacity).fill(0);
  let front = 0;
  let rear = 0;
  let size = 0;
  let lastValue = 0;
  let lastOpOk = true;

  for (const op of ops) {
    if (op.kind === 'enqueue') {
      if (rear >= capacity) {
        lastOpOk = false;
        continue;
      }
      buf[rear++] = op.value;
      size++;
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'dequeue') {
      if (size === 0) {
        lastOpOk = false;
        continue;
      }
      lastValue = buf[front++];
      size--;
      if (size === 0) {
        front = 0;
        rear = 0;
      }
      lastOpOk = true;
    } else if (op.kind === 'peek') {
      if (size === 0) {
        lastOpOk = false;
        continue;
      }
      lastValue = buf[front];
      lastOpOk = true;
    }
  }
  return { values: size > 0 ? buf.slice(front, rear) : [], lastValue, lastOpOk };
}
