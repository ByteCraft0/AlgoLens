export function arrayDeque(capacity, ops = []) {
  if (!Number.isInteger(capacity) || capacity <= 0 || capacity > 1000000) {
    throw new RangeError('Invalid deque capacity');
  }
  const buf = new Array(capacity).fill(0);
  let front = 0;
  let rear = 0;
  let size = 0;
  let lastValue = 0;
  let lastOpOk = true;

  for (const op of ops) {
    if (op.kind === 'insert-front' || op.kind === 'insert-rear') {
      if (size >= capacity) {
        lastOpOk = false;
        continue;
      }
      if (size === 0) {
        front = 0;
        rear = 0;
      } else if (op.kind === 'insert-front') {
        front = (front - 1 + capacity) % capacity;
      } else {
        rear = (rear + 1) % capacity;
      }
      buf[op.kind === 'insert-front' ? front : rear] = op.value;
      size++;
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'delete-front' || op.kind === 'delete-rear') {
      if (size === 0) {
        lastOpOk = false;
        continue;
      }
      const isFront = op.kind === 'delete-front';
      lastValue = buf[isFront ? front : rear];
      size--;
      if (size === 0) {
        front = 0;
        rear = 0;
      } else if (isFront) {
        front = (front + 1) % capacity;
      } else {
        rear = (rear - 1 + capacity) % capacity;
      }
      lastOpOk = true;
    } else if (op.kind === 'peek-front' || op.kind === 'peek-rear') {
      if (size === 0) {
        lastOpOk = false;
        continue;
      }
      lastValue = buf[op.kind === 'peek-front' ? front : rear];
      lastOpOk = true;
    }
  }

  const values = [];
  for (let k = 0; k < size; k++) values.push(buf[(front + k) % capacity]);
  return { values, lastValue, lastOpOk };
}
