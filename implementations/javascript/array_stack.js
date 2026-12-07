export function arrayStack(capacity, ops = []) {
  if (!Number.isInteger(capacity) || capacity <= 0 || capacity > 1000000) {
    throw new RangeError('Invalid stack capacity');
  }
  const buf = new Array(capacity).fill(0);
  let size = 0;
  let lastValue = 0;
  let lastOpOk = true;

  for (const op of ops) {
    if (op.kind === 'push') {
      if (size >= capacity) {
        lastOpOk = false;
        continue;
      }
      buf[size++] = op.value;
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'pop') {
      if (size === 0) {
        lastOpOk = false;
        continue;
      }
      lastValue = buf[--size];
      lastOpOk = true;
    } else if (op.kind === 'peek') {
      if (size === 0) {
        lastOpOk = false;
        continue;
      }
      lastValue = buf[size - 1];
      lastOpOk = true;
    }
  }
  return { values: buf.slice(0, size), lastValue, lastOpOk };
}
