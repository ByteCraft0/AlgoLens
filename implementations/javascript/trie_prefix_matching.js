class TrieNode {
  constructor() {
    this.children = Object.create(null);
    this.isTerminal = false;
  }
}

function validate(w, allowEmpty = false) {
  if (typeof w !== 'string') throw new Error('Word must be a string.');
  if (w === '') {
    if (allowEmpty) return;
    throw new Error('Word cannot be empty.');
  }
  if (!/^[a-z]+$/.test(w)) throw new Error('Trie supports lowercase ASCII [a-z] only.');
}

export function triePrefixMatching(words = [], prefix = '') {
  validate(prefix, true);
  const root = new TrieNode();
  for (const w of words) {
    validate(w);
    let curr = root;
    for (const ch of w) {
      if (!curr.children[ch]) curr.children[ch] = new TrieNode();
      curr = curr.children[ch];
    }
    curr.isTerminal = true;
  }
  let curr = root;
  for (const ch of prefix) {
    if (!curr.children[ch]) return [];
    curr = curr.children[ch];
  }
  const out = [];
  function dfs(node, path) {
    if (node.isTerminal) out.push(path);
    for (const ch of Object.keys(node.children).sort()) {
      dfs(node.children[ch], path + ch);
    }
  }
  dfs(curr, prefix);
  return out;
}
