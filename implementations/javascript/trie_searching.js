class TrieNode {
  constructor() {
    this.children = Object.create(null);
    this.isTerminal = false;
  }
}

function validate(w) {
  if (typeof w !== 'string' || !/^[a-z]+$/.test(w)) {
    throw new Error('Trie supports lowercase ASCII [a-z] words only.');
  }
}

export function trieSearching(words = [], query) {
  validate(query);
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
  for (const ch of query) {
    if (!curr.children[ch]) return false;
    curr = curr.children[ch];
  }
  return curr.isTerminal;
}
