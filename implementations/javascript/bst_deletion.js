class BstNode {
  constructor(key) {
    this.key = key;
    this.left = null;
    this.right = null;
  }
}

function insertNode(root, key) {
  if (!root) return { root: new BstNode(key), ok: true };
  let curr = root;
  while (true) {
    if (key === curr.key) return { root, ok: false };
    if (key < curr.key) {
      if (!curr.left) { curr.left = new BstNode(key); return { root, ok: true }; }
      curr = curr.left;
    } else {
      if (!curr.right) { curr.right = new BstNode(key); return { root, ok: true }; }
      curr = curr.right;
    }
  }
}

function deleteNode(root, key) {
  if (!root) return { root: null, ok: false };
  if (key < root.key) {
    const r = deleteNode(root.left, key);
    root.left = r.root;
    return { root, ok: r.ok };
  }
  if (key > root.key) {
    const r = deleteNode(root.right, key);
    root.right = r.root;
    return { root, ok: r.ok };
  }
  if (!root.left) return { root: root.right, ok: true };
  if (!root.right) return { root: root.left, ok: true };
  let succ = root.right;
  while (succ.left) succ = succ.left;
  root.key = succ.key;
  root.right = deleteNode(root.right, succ.key).root;
  return { root, ok: true };
}

export function bstDeletion(initial = [], ops = []) {
  let root = null;
  let lastOpOk = true;
  for (const v of initial) root = insertNode(root, v).root;
  for (const op of ops) {
    if (op.kind === 'insert') {
      const r = insertNode(root, op.value);
      root = r.root;
      lastOpOk = r.ok;
    } else if (op.kind === 'delete') {
      const r = deleteNode(root, op.value);
      root = r.root;
      lastOpOk = r.ok;
    }
  }
  const values = [];
  function inorder(n) {
    if (!n) return;
    inorder(n.left);
    values.push(n.key);
    inorder(n.right);
  }
  inorder(root);
  return { values, lastOpOk };
}
