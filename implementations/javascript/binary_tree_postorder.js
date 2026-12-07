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

export function binaryTreePostorder(tokens) {
  const root = buildTree(tokens);
  const out = [];
  function dfs(node) {
    if (!node) return;
    dfs(node.left);
    dfs(node.right);
    out.push(node.key);
  }
  dfs(root);
  return out;
}
