export function segmentTree(initial = [], ops = []) {
  const n = initial.length;
  if (n === 0) return { values: [], lastOpOk: ops.length === 0 };
  const tree = new Array(4 * n).fill(0);

  function build(node, l, r) {
    if (l === r) { tree[node] = initial[l]; return; }
    const mid = Math.floor((l + r) / 2);
    build(node * 2, l, mid);
    build(node * 2 + 1, mid + 1, r);
    tree[node] = tree[node * 2] + tree[node * 2 + 1];
  }

  function update(node, l, r, idx, val) {
    if (l === r) { tree[node] = val; return; }
    const mid = Math.floor((l + r) / 2);
    if (idx <= mid) update(node * 2, l, mid, idx, val);
    else update(node * 2 + 1, mid + 1, r, idx, val);
    tree[node] = tree[node * 2] + tree[node * 2 + 1];
  }

  function query(node, l, r, ql, qr) {
    if (qr < l || r < ql) return 0;
    if (ql <= l && r <= qr) return tree[node];
    const mid = Math.floor((l + r) / 2);
    return query(node * 2, l, mid, ql, qr) + query(node * 2 + 1, mid + 1, r, ql, qr);
  }

  build(1, 0, n - 1);
  const values = [];
  let lastOpOk = true;
  for (const op of ops) {
    if (op.kind === 'query') {
      if (op.left < 0 || op.right < op.left || op.right >= n) { lastOpOk = false; continue; }
      values.push(query(1, 0, n - 1, op.left, op.right));
      lastOpOk = true;
    } else if (op.kind === 'update') {
      if (op.index < 0 || op.index >= n) { lastOpOk = false; continue; }
      update(1, 0, n - 1, op.index, op.value);
      lastOpOk = true;
    }
  }
  return { values, lastOpOk };
}
