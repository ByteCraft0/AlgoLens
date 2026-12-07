const EMPTY = 0;
const OCCUPIED = 1;
const DELETED = 2;

function largestPrimeLt(n) {
  for (let c = Math.max(1, n - 1); c >= 2; c -= 1) {
    let prime = true;
    for (let d = 2; d * d <= c; d += 1) {
      if (c % d === 0) { prime = false; break; }
    }
    if (prime) return c;
  }
  return 1;
}

export function hashDoubleHashing(capacity, ops = []) {
  if (!Number.isInteger(capacity) || capacity <= 0) throw new Error('Capacity must be positive.');
  const keys = new Array(capacity).fill(0);
  const status = new Array(capacity).fill(EMPTY);
  const primeR = largestPrimeLt(capacity);
  let size = 0;
  let found = false;
  let lastOpOk = true;

  for (const op of ops) {
    const h1 = ((op.key % capacity) + capacity) % capacity;
    let h2 = primeR - (((op.key % primeR) + primeR) % primeR);
    if (h2 === 0) h2 = 1;

    if (op.kind === 'insert') {
      let firstTomb = -1;
      let done = false;
      let dup = false;
      for (let s = 0; s < capacity; s += 1) {
        const idx = (h1 + s * h2) % capacity;
        if (status[idx] === EMPTY) {
          const t = firstTomb !== -1 ? firstTomb : idx;
          keys[t] = op.key; status[t] = OCCUPIED; size += 1; done = true; break;
        }
        if (status[idx] === OCCUPIED && keys[idx] === op.key) { dup = true; break; }
        if (status[idx] === DELETED && firstTomb === -1) firstTomb = idx;
      }
      if (!done && !dup && firstTomb !== -1) {
        keys[firstTomb] = op.key; status[firstTomb] = OCCUPIED; size += 1; done = true;
      }
      lastOpOk = done;
    } else if (op.kind === 'search') {
      found = false;
      for (let s = 0; s < capacity; s += 1) {
        const idx = (h1 + s * h2) % capacity;
        if (status[idx] === EMPTY) break;
        if (status[idx] === OCCUPIED && keys[idx] === op.key) { found = true; break; }
      }
      lastOpOk = true;
    } else if (op.kind === 'delete') {
      let del = false;
      for (let s = 0; s < capacity; s += 1) {
        const idx = (h1 + s * h2) % capacity;
        if (status[idx] === EMPTY) break;
        if (status[idx] === OCCUPIED && keys[idx] === op.key) {
          status[idx] = DELETED; size -= 1; del = true; break;
        }
      }
      lastOpOk = del;
    }
  }
  return { size, found, lastOpOk };
}
