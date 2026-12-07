function siftUp(h, idx) {
  while (idx > 0) {
    const p = Math.floor((idx - 1) / 2);
    if (h[idx] < h[p]) {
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
    if (l < n && h[l] < h[best]) best = l;
    if (r < n && h[r] < h[best]) best = r;
    if (best === idx) break;
    [h[idx], h[best]] = [h[best], h[idx]];
    idx = best;
  }
}

export function minHeap(initial = [], ops = []) {
  const h = [...initial];
  for (let i = Math.floor(h.length / 2) - 1; i >= 0; i -= 1) siftDown(h, i);
  let lastValue = 0;
  let lastOpOk = true;
  for (const op of ops) {
    if (op.kind === 'insert') {
      h.push(op.value);
      siftUp(h, h.length - 1);
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'extract') {
      if (h.length === 0) { lastOpOk = false; continue; }
      lastValue = h[0];
      const back = h.pop();
      if (h.length > 0) { h[0] = back; siftDown(h, 0); }
      lastOpOk = true;
    } else if (op.kind === 'peek') {
      if (h.length === 0) { lastOpOk = false; continue; }
      lastValue = h[0];
      lastOpOk = true;
    }
  }
  return { values: h, lastValue, lastOpOk };
}
