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

function insertAvl(root, key, state) {
  if (!root) { state.ok = true; return new AvlNode(key); }
  if (key < root.key) root.left = insertAvl(root.left, key, state);
  else if (key > root.key) root.right = insertAvl(root.right, key, state);
  else { state.ok = false; return root; }

  updateH(root);
  const b = bfOf(root);
  if (b > 1 && key < root.left.key) return rotRight(root);
  if (b < -1 && key > root.right.key) return rotLeft(root);
  if (b > 1 && key > root.left.key) {
    root.left = rotLeft(root.left);
    return rotRight(root);
  }
  if (b < -1 && key < root.right.key) {
    root.right = rotRight(root.right);
    return rotLeft(root);
  }
  return root;
}

export function avlTreeInsertion(initial = [], ops = []) {
  let root = null;
  const state = { ok: true };
  for (const v of initial) root = insertAvl(root, v, state);
  for (const op of ops) {
    if (op.kind === 'insert') root = insertAvl(root, op.value, state);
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
