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

export function trieInsertion(words = []) {
  const root = new TrieNode();
  let count = 0;
  for (const w of words) {
    validate(w);
    let curr = root;
    for (const ch of w) {
      if (!curr.children[ch]) curr.children[ch] = new TrieNode();
      curr = curr.children[ch];
    }
    if (!curr.isTerminal) {
      curr.isTerminal = true;
      count += 1;
    }
  }
  return count;
}
