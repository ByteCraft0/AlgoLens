class BtNode {
  constructor(key) {
    this.key = key;
    this.left = null;
    this.right = null;
  }
}

function buildTree(tokens) {
  if (!tokens || tokens.length === 0 || tokens[0] === null || tokens[0] === undefined) return null;
  const root = new BtNode(tokens[0]);
  const q = [root];
  let idx = 1;
  while (q.length > 0 && idx < tokens.length) {
    const p = q.shift();
    if (idx < tokens.length) {
      if (tokens[idx] !== null && tokens[idx] !== undefined) {
        p.left = new BtNode(tokens[idx]);
        q.push(p.left);
      }
      idx += 1;
    }
    if (idx < tokens.length) {
      if (tokens[idx] !== null && tokens[idx] !== undefined) {
        p.right = new BtNode(tokens[idx]);
        q.push(p.right);
      }
      idx += 1;
    }
  }
  return root;
}

export function bstValidation(tokens) {
  const root = buildTree(tokens);
  function check(node, lo, hi) {
    if (!node) return true;
    if (lo !== null && node.key <= lo) return false;
    if (hi !== null && node.key >= hi) return false;
    return check(node.left, lo, node.key) && check(node.right, node.key, hi);
  }
  return check(root, null, null);
}
