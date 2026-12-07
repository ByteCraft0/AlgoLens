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

export function binaryTreeHeight(tokens) {
  const root = buildTree(tokens);
  function height(node) {
    if (!node) return -1;
    return 1 + Math.max(height(node.left), height(node.right));
  }
  return height(root);
}
