export function hashSeparateChaining(capacity, ops = []) {
  if (!Number.isInteger(capacity) || capacity <= 0) throw new Error('Capacity must be positive.');
  const buckets = Array.from({ length: capacity }, () => []);
  let size = 0;
  let found = false;
  let lastOpOk = true;

  for (const op of ops) {
    const b = ((op.key % capacity) + capacity) % capacity;
    if (op.kind === 'insert') {
      if (buckets[b].includes(op.key)) { lastOpOk = false; }
      else { buckets[b].push(op.key); size += 1; lastOpOk = true; }
    } else if (op.kind === 'search') {
      found = buckets[b].includes(op.key);
      lastOpOk = true;
    } else if (op.kind === 'delete') {
      const idx = buckets[b].indexOf(op.key);
      if (idx === -1) { lastOpOk = false; }
      else { buckets[b].splice(idx, 1); size -= 1; lastOpOk = true; }
    }
  }
  return { size, found, lastOpOk };
}
