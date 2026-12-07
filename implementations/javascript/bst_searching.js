class BstNode {
  constructor(key) {
    this.key = key;
    this.left = null;
    this.right = null;
  }
}

function insertNode(root, key) {
  if (!root) return new BstNode(key);
  let curr = root;
  while (true) {
    if (key === curr.key) return root;
    if (key < curr.key) {
      if (!curr.left) { curr.left = new BstNode(key); return root; }
      curr = curr.left;
    } else {
      if (!curr.right) { curr.right = new BstNode(key); return root; }
      curr = curr.right;
    }
  }
}

export function bstSearching(initial = [], target) {
  let root = null;
  for (const v of initial) root = insertNode(root, v);
  let curr = root;
  while (curr) {
    if (target === curr.key) return true;
    curr = target < curr.key ? curr.left : curr.right;
  }
  return false;
}
