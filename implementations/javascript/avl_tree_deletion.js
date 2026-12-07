class AvlNode {
  constructor(key) {
    this.key = key;
    this.height = 0;
    this.left = null;
    this.right = null;
  }
}

const hOf = (n) => (n ? n.height : -1);
const updateH = (n) => { n.height = 1 + Math.max(hOf(n.left), hOf(n.right)); };
const bfOf = (n) => (n ? hOf(n.left) - hOf(n.right) : 0);

function rotRight(y) {
  const x = y.left;
  y.left = x.right;
  x.right = y;
  updateH(y);
  updateH(x);
  return x;
}

function rotLeft(x) {
  const y = x.right;
  x.right = y.left;
  y.left = x;
  updateH(x);
  updateH(y);
  return y;
}

function rebalance(root) {
  updateH(root);
  const b = bfOf(root);
  if (b > 1 && bfOf(root.left) >= 0) return rotRight(root);
  if (b > 1 && bfOf(root.left) < 0) {
    root.left = rotLeft(root.left);
    return rotRight(root);
  }
  if (b < -1 && bfOf(root.right) <= 0) return rotLeft(root);
  if (b < -1 && bfOf(root.right) > 0) {
    root.right = rotRight(root.right);
    return rotLeft(root);
  }
  return root;
}

function insertAvl(root, key, state) {
  if (!root) { state.ok = true; return new AvlNode(key); }
  if (key < root.key) root.left = insertAvl(root.left, key, state);
  else if (key > root.key) root.right = insertAvl(root.right, key, state);
  else { state.ok = false; return root; }
  return rebalance(root);
}

function deleteAvl(root, key, state) {
  if (!root) { state.ok = false; return null; }
  if (key < root.key) root.left = deleteAvl(root.left, key, state);
  else if (key > root.key) root.right = deleteAvl(root.right, key, state);
  else {
    state.ok = true;
    if (!root.left) return root.right;
    if (!root.right) return root.left;
    let succ = root.right;
    while (succ.left) succ = succ.left;
    root.key = succ.key;
    root.right = deleteAvl(root.right, succ.key, { ok: false });
  }
  return rebalance(root);
}

export function avlTreeDeletion(initial = [], ops = []) {
  let root = null;
  const state = { ok: true };
  for (const v of initial) root = insertAvl(root, v, state);
  for (const op of ops) {
    if (op.kind === 'insert') root = insertAvl(root, op.value, state);
    else if (op.kind === 'delete') root = deleteAvl(root, op.value, state);
  }
  const values = [];
  function inorder(n) {
    if (!n) return;
    inorder(n.left);
    values.push(n.key);
    inorder(n.right);
  }
  inorder(root);
  return { values, height: hOf(root), lastOpOk: state.ok };
}
