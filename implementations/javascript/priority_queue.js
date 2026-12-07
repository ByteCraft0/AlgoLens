function less(a, b) {
  if (a.priority !== b.priority) return a.priority < b.priority;
  return a.seq < b.seq;
}

function siftUp(h, idx) {
  while (idx > 0) {
    const p = Math.floor((idx - 1) / 2);
    if (less(h[idx], h[p])) {
      [h[idx], h[p]] = [h[p], h[idx]];
      idx = p;
    } else break;
  }
}

function siftDown(h, idx) {
  const n = h.length;
  while (true) {
    const l = 2 * idx + 1;
    const r = 2 * idx + 2;
    let best = idx;
    if (l < n && less(h[l], h[best])) best = l;
    if (r < n && less(h[r], h[best])) best = r;
    if (best === idx) break;
    [h[idx], h[best]] = [h[best], h[idx]];
    idx = best;
  }
}

export function priorityQueue(ops = []) {
  const h = [];
  let seq = 1;
  let lastValue = 0;
  let lastOpOk = true;
  for (const op of ops) {
    if (op.kind === 'enqueue') {
      const prio = op.priority !== undefined ? op.priority : op.value;
      h.push({ value: op.value, priority: prio, seq: seq++ });
      siftUp(h, h.length - 1);
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'dequeue') {
      if (h.length === 0) { lastOpOk = false; continue; }
      lastValue = h[0].value;
      const back = h.pop();
      if (h.length > 0) { h[0] = back; siftDown(h, 0); }
      lastOpOk = true;
    } else if (op.kind === 'peek') {
      if (h.length === 0) { lastOpOk = false; continue; }
      lastValue = h[0].value;
      lastOpOk = true;
    }
  }
  return { values: h.map((x) => x.value), lastValue, lastOpOk };
}
