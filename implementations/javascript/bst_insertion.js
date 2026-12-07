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

export function bstInsertion(initial = [], ops = []) {
  let root = null;
  let lastOpOk = true;
  for (const v of initial) root = insertNode(root, v).root;
  for (const op of ops) {
    if (op.kind === 'insert') {
      const res = insertNode(root, op.value);
      root = res.root;
      lastOpOk = res.ok;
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
