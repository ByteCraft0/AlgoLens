const RED = 0;
const BLACK = 1;

class RbNode {
  constructor(key, color = RED, parent = null) {
    this.key = key;
    this.color = color;
    this.left = null;
    this.right = null;
    this.parent = parent;
  }
}

function rotLeft(rootRef, x) {
  const y = x.right;
  x.right = y.left;
  if (y.left) y.left.parent = x;
  y.parent = x.parent;
  if (!x.parent) rootRef.root = y;
  else if (x === x.parent.left) x.parent.left = y;
  else x.parent.right = y;
  y.left = x;
  x.parent = y;
}

function rotRight(rootRef, y) {
  const x = y.left;
  y.left = x.right;
  if (x.right) x.right.parent = y;
  x.parent = y.parent;
  if (!y.parent) rootRef.root = x;
  else if (y === y.parent.left) y.parent.left = x;
  else y.parent.right = x;
  x.right = y;
  y.parent = x;
}

function rbInsert(rootRef, key) {
  let curr = rootRef.root;
  let parent = null;
  while (curr) {
    parent = curr;
    if (key === curr.key) return false;
    curr = key < curr.key ? curr.left : curr.right;
  }
  let z = new RbNode(key, RED, parent);
  if (!parent) rootRef.root = z;
  else if (key < parent.key) parent.left = z;
  else parent.right = z;

  while (z !== rootRef.root && z.parent.color === RED) {
    let p = z.parent;
    const g = p.parent;
    if (p === g.left) {
      const u = g.right;
      if (u && u.color === RED) {
        p.color = BLACK;
        u.color = BLACK;
        g.color = RED;
        z = g;
      } else {
        if (z === p.right) {
          z = p;
          rotLeft(rootRef, z);
          p = z.parent;
        }
        p.color = BLACK;
        g.color = RED;
        rotRight(rootRef, g);
      }
    } else {
      const u = g.left;
      if (u && u.color === RED) {
        p.color = BLACK;
        u.color = BLACK;
        g.color = RED;
        z = g;
      } else {
        if (z === p.left) {
          z = p;
          rotRight(rootRef, z);
          p = z.parent;
        }
        p.color = BLACK;
        g.color = RED;
        rotLeft(rootRef, g);
      }
    }
  }
  rootRef.root.color = BLACK;
  return true;
}

export function redBlackTreeInsertion(initial = [], ops = []) {
  const rootRef = { root: null };
  let lastOpOk = true;
  for (const v of initial) rbInsert(rootRef, v);
  for (const op of ops) {
    if (op.kind === 'insert') lastOpOk = rbInsert(rootRef, op.value);
  }
  const values = [];
  function inorder(n) {
    if (!n) return;
    inorder(n.left);
    values.push(n.key);
    inorder(n.right);
  }
  inorder(rootRef.root);
  return { values, lastOpOk };
}
