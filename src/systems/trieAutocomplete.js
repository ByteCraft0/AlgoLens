/**
 * @file trieAutocomplete.js
 * Deterministic Trie Autocomplete simulation engine for P05 Laboratory 01.
 * Separated from rendering logic; includes linear-scan comparison and reference oracle.
 */

export const MAX_AUTOCOMPLETE_WORDS = 500;
export const MAX_WORD_LENGTH = 48;

/**
 * Documented character normalization:
 * Trims whitespace, lowercases, and retains [a-z0-9_-].
 * @param {string} raw
 * @returns {string}
 */
export function normalizeTrieWord(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, MAX_WORD_LENGTH);
}

class TrieNode {
  constructor(id, char = '', parentId = null) {
    this.id = id;
    this.char = char;
    this.parentId = parentId;
    this.children = new Map();
    this.isTerminal = false;
    this.weight = 0;
    this.word = null;
  }
}

export class TrieAutocompleteEngine {
  constructor() {
    this.nextNodeId = 1;
    this.root = new TrieNode('root', '', null);
    this.wordMap = new Map(); // normalized word -> weight
    this.nodeCount = 1;
  }

  insert(rawWord, weight = 1) {
    const word = normalizeTrieWord(rawWord);
    if (!word) {
      return { valid: false, reason: 'Word must contain at least one alphanumeric, "_" or "-" character.' };
    }
    if (!this.wordMap.has(word) && this.wordMap.size >= MAX_AUTOCOMPLETE_WORDS) {
      return { valid: false, reason: `Bounded dictionary limit (${MAX_AUTOCOMPLETE_WORDS} words) reached.` };
    }

    const steps = [];
    let cur = this.root;
    let charComparisons = 0;
    const pathIds = [cur.id];

    for (let i = 0; i < word.length; i += 1) {
      const ch = word[i];
      charComparisons += 1;
      let child = cur.children.get(ch);
      let created = false;
      if (!child) {
        child = new TrieNode(`n${this.nextNodeId++}`, ch, cur.id);
        cur.children.set(ch, child);
        this.nodeCount += 1;
        created = true;
      }
      cur = child;
      pathIds.push(cur.id);
      steps.push({
        op: created ? 'create-node' : 'traverse',
        char: ch,
        nodeId: cur.id,
        pathIds: [...pathIds],
        explanation: created
          ? `Created node for '${ch}' along prefix "${word.slice(0, i + 1)}".`
          : `Reused shared prefix node '${ch}' for "${word.slice(0, i + 1)}".`,
      });
    }

    const isDuplicate = cur.isTerminal;
    cur.isTerminal = true;
    cur.word = word;
    cur.weight = isDuplicate ? cur.weight + Math.max(1, Number(weight) || 1) : Math.max(1, Number(weight) || 1);
    this.wordMap.set(word, cur.weight);

    steps.push({
      op: isDuplicate ? 'update-terminal' : 'mark-terminal',
      nodeId: cur.id,
      pathIds: [...pathIds],
      explanation: isDuplicate
        ? `Duplicate word "${word}" updated frequency weight to ${cur.weight}.`
        : `Marked "${word}" as terminal word (weight ${cur.weight}).`,
    });

    return {
      valid: true,
      word,
      duplicate: isDuplicate,
      charComparisons,
      steps,
      snapshot: this.getSnapshot(),
    };
  }

  delete(rawWord) {
    const word = normalizeTrieWord(rawWord);
    if (!word) return { valid: false, deleted: false, prunedNodeIds: [], steps: [] };

    const path = [this.root];
    let cur = this.root;
    for (let i = 0; i < word.length; i += 1) {
      const next = cur.children.get(word[i]);
      if (!next) {
        return {
          valid: true,
          deleted: false,
          prunedNodeIds: [],
          steps: [{ op: 'not-found', pathIds: path.map((n) => n.id), explanation: `Word "${word}" not found in trie.` }],
          snapshot: this.getSnapshot(),
        };
      }
      path.push(next);
      cur = next;
    }

    if (!cur.isTerminal) {
      return {
        valid: true,
        deleted: false,
        prunedNodeIds: [],
        steps: [{ op: 'not-terminal', pathIds: path.map((n) => n.id), explanation: `"${word}" is only a prefix, not a complete stored word.` }],
        snapshot: this.getSnapshot(),
      };
    }

    cur.isTerminal = false;
    cur.weight = 0;
    cur.word = null;
    this.wordMap.delete(word);

    const prunedNodeIds = [];
    const steps = [{
      op: 'unmark-terminal',
      nodeId: cur.id,
      pathIds: path.map((n) => n.id),
      explanation: `Unmarked terminal flag for "${word}".`,
    }];

    // Bottom-up pruning of unused non-terminal leaf nodes
    for (let i = path.length - 1; i >= 1; i -= 1) {
      const node = path[i];
      const parent = path[i - 1];
      if (!node.isTerminal && node.children.size === 0) {
        parent.children.delete(node.char);
        this.nodeCount -= 1;
        prunedNodeIds.push(node.id);
        steps.push({
          op: 'prune-node',
          nodeId: node.id,
          prunedNodeIds: [...prunedNodeIds],
          pathIds: path.slice(0, i).map((n) => n.id),
          explanation: `Pruned unused node '${node.char}' (${node.id}) with zero children.`,
        });
      } else {
        break;
      }
    }

    return {
      valid: true,
      deleted: true,
      prunedNodeIds,
      steps,
      snapshot: this.getSnapshot(),
    };
  }

  searchWord(rawWord) {
    const word = normalizeTrieWord(rawWord);
    if (!word) return false;
    let cur = this.root;
    for (let i = 0; i < word.length; i += 1) {
      cur = cur.children.get(word[i]);
      if (!cur) return false;
    }
    return Boolean(cur.isTerminal);
  }

  autocomplete(rawPrefix, limit = 8) {
    const prefix = normalizeTrieWord(rawPrefix);
    const maxResults = Math.max(1, Math.min(50, Math.floor(Number(limit) || 8)));
    const steps = [];
    let charComparisons = 0;
    let nodesVisited = 1; // root
    let cur = this.root;
    const traversalPathIds = [cur.id];

    for (let i = 0; i < prefix.length; i += 1) {
      const ch = prefix[i];
      charComparisons += 1;
      const next = cur.children.get(ch);
      if (!next) {
        steps.push({
          op: 'prefix-miss',
          pathIds: [...traversalPathIds],
          matchingWords: [],
          explanation: `No edge for '${ch}' after "${prefix.slice(0, i)}"; 0 matches.`,
        });
        return {
          prefix,
          suggestions: [],
          matchingWordCount: 0,
          charComparisons,
          nodesVisited,
          traversalPathIds,
          steps,
        };
      }
      cur = next;
      nodesVisited += 1;
      traversalPathIds.push(cur.id);
      steps.push({
        op: 'prefix-step',
        char: ch,
        nodeId: cur.id,
        pathIds: [...traversalPathIds],
        explanation: `Matched prefix character '${ch}' (${prefix.slice(0, i + 1)}).`,
      });
    }

    // DFS subtrie to enumerate all matching words deterministically
    const matches = [];
    const stack = [cur];
    const visitedIds = new Set(traversalPathIds);

    while (stack.length > 0) {
      const node = stack.pop();
      if (node !== cur) nodesVisited += 1;
      visitedIds.add(node.id);
      if (node.isTerminal && node.word) {
        matches.push({ word: node.word, weight: node.weight });
      }
      // Push children in reverse sorted order so pop visits lexicographically
      const keys = Array.from(node.children.keys()).sort().reverse();
      for (const k of keys) {
        stack.push(node.children.get(k));
      }
    }

    matches.sort((a, b) => {
      if (b.weight !== a.weight) return b.weight - a.weight;
      return a.word.localeCompare(b.word);
    });

    const suggestions = matches.slice(0, maxResults);
    steps.push({
      op: 'enumerate-suggestions',
      pathIds: [...traversalPathIds],
      matchingNodeIds: Array.from(visitedIds),
      matchingWords: suggestions.map((s) => s.word),
      explanation: `Enumerated ${matches.length} matching word(s); returning top ${suggestions.length}.`,
    });

    return {
      prefix,
      suggestions,
      matchingWordCount: matches.length,
      charComparisons,
      nodesVisited,
      traversalPathIds,
      steps,
    };
  }

  linearScanCompare(rawPrefix, limit = 8) {
    const prefix = normalizeTrieWord(rawPrefix);
    const maxResults = Math.max(1, Math.min(50, Math.floor(Number(limit) || 8)));
    let charComparisons = 0;
    let itemsScanned = 0;
    const matches = [];

    for (const [word, weight] of this.wordMap.entries()) {
      itemsScanned += 1;
      if (prefix.length === 0) {
        matches.push({ word, weight });
        continue;
      }
      if (word.length < prefix.length) {
        charComparisons += Math.min(word.length, 1);
        continue;
      }
      let ok = true;
      for (let i = 0; i < prefix.length; i += 1) {
        charComparisons += 1;
        if (word[i] !== prefix[i]) {
          ok = false;
          break;
        }
      }
      if (ok) matches.push({ word, weight });
    }

    matches.sort((a, b) => (b.weight !== a.weight ? b.weight - a.weight : a.word.localeCompare(b.word)));
    return {
      suggestions: matches.slice(0, maxResults),
      matchingWordCount: matches.length,
      charComparisons,
      itemsScanned,
    };
  }

  getSnapshot() {
    const nodes = [];
    const edges = [];
    const queue = [{ node: this.root, depth: 0, prefix: '' }];
    while (queue.length > 0) {
      const { node, depth, prefix } = queue.shift();
      nodes.push({
        id: node.id,
        char: node.char || 'ROOT',
        depth,
        prefix,
        isTerminal: node.isTerminal,
        weight: node.weight,
        word: node.word,
      });
      const keys = Array.from(node.children.keys()).sort();
      for (const ch of keys) {
        const child = node.children.get(ch);
        edges.push({ from: node.id, to: child.id, char: ch });
        queue.push({ node: child, depth: depth + 1, prefix: prefix + ch });
      }
    }
    return {
      nodeCount: this.nodeCount,
      wordCount: this.wordMap.size,
      estimatedBytes: this.nodeCount * 64 + this.wordMap.size * 24,
      nodes,
      edges,
    };
  }
}

/**
 * Independent straightforward reference implementation for verification.
 */
export function referenceAutocompleteOracle(words, rawPrefix, limit = 8) {
  const counts = new Map();
  for (const w of words) {
    const norm = normalizeTrieWord(w);
    if (!norm) continue;
    counts.set(norm, (counts.get(norm) || 0) + 1);
  }
  const prefix = normalizeTrieWord(rawPrefix);
  const matches = [];
  for (const [word, weight] of counts.entries()) {
    if (word.startsWith(prefix)) matches.push({ word, weight });
  }
  matches.sort((a, b) => (b.weight !== a.weight ? b.weight - a.weight : a.word.localeCompare(b.word)));
  return matches.slice(0, Math.max(1, limit));
}

export const AUTOCOMPLETE_PRESETS = Object.freeze([
  {
    id: 'shared-prefixes',
    label: 'Shared Prefixes',
    prefix: 'alg',
    words: ['algo', 'algorithm', 'algolens', 'algebra', 'align', 'allocate', 'array', 'avl'],
  },
  {
    id: 'duplicate-words',
    label: 'Duplicate Frequency Ranking',
    prefix: 'ca',
    words: ['cache', 'cache', 'cache', 'car', 'card', 'card', 'cart', 'cat'],
  },
  {
    id: 'rare-prefixes',
    label: 'Rare & Missing Prefixes',
    prefix: 'zx',
    words: ['binary', 'bitset', 'bloom', 'bipartite', 'bellman', 'backtrack'],
  },
  {
    id: 'large-bounded',
    label: 'Bounded CS Dictionary (24 words)',
    prefix: 'tr',
    words: [
      'tree', 'trie', 'traversal', 'transpose', 'trace', 'tuple', 'two-pointer',
      'sort', 'search', 'stack', 'segment', 'sliding', 'sparse', 'spanning',
      'graph', 'greedy', 'hash', 'heap', 'huffman', 'dijkstra', 'dynamic',
      'queue', 'quicksort', 'radix',
    ],
  },
]);
