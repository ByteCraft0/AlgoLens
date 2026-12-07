export function fenwickTree(initial = [], ops = []) {
  const n = initial.length;
  if (n === 0) return { values: [], lastOpOk: ops.length === 0 };
  const bit = new Array(n + 1).fill(0);

  function add(idx0, delta) {
    let i = idx0 + 1;
    while (i <= n) {
      bit[i] += delta;
      i += i & -i;
    }
  }

  function prefix(idx0) {
    let s = 0;
    let i = idx0 + 1;
    while (i > 0) {
      s += bit[i];
      i -= i & -i;
    }
    return s;
  }

  for (let i = 0; i < n; i += 1) add(i, initial[i]);
  const values = [];
  let lastOpOk = true;
  for (const op of ops) {
    if (op.kind === 'prefix') {
      if (op.index < 0 || op.index >= n) { lastOpOk = false; continue; }
      values.push(prefix(op.index));
      lastOpOk = true;
    } else if (op.kind === 'range') {
      if (op.left < 0 || op.right < op.left || op.right >= n) { lastOpOk = false; continue; }
      values.push(prefix(op.right) - (op.left > 0 ? prefix(op.left - 1) : 0));
      lastOpOk = true;
    } else if (op.kind === 'update') {
      if (op.index < 0 || op.index >= n) { lastOpOk = false; continue; }
      add(op.index, op.delta);
      lastOpOk = true;
    }
  }
  return { values, lastOpOk };
}
