/**
 * @file contracts.js
 * Shared Tree & Hashing Contracts, Resource Limits, Visual States, and Input Validators for Phase 04.
 */

export const TREE_LIMITS = Object.freeze({
  MAX_BINARY_NODES: 31,
  MAX_TRIE_NODES: 50,
  MAX_HEAP_SIZE: 31,
  MAX_SEGMENT_ARRAY: 16,
  MAX_FENWICK_ARRAY: 32,
  MAX_HASH_CAPACITY: 31,
  DEFAULT_HASH_CAPACITY: 11,
  MAX_FRAMES_PER_OP: 400,
  INT32_MIN: -2147483648,
  INT32_MAX: 2147483647,
});

export const TreeNodeVisualState = Object.freeze({
  DEFAULT: 'default',
  ROOT: 'root',
  SELECTED: 'selected',
  CURRENT: 'current',
  DISCOVERED: 'discovered',
  VISITED: 'visited',
  MATCHED: 'matched',
  INSERTED: 'inserted',
  PENDING_DELETION: 'pending-deletion',
  DELETED: 'deleted',
  ROTATING: 'rotating',
  IMBALANCED: 'imbalanced',
  COMPLETED: 'completed',
});

export const TreeOperationType = Object.freeze({
  INIT: 'init',
  PREORDER: 'preorder',
  INORDER: 'inorder',
  POSTORDER: 'postorder',
  LEVEL_ORDER: 'level-order',
  HEIGHT: 'height',
  DIAMETER: 'diameter',
  INSERT: 'insert',
  DELETE: 'delete',
  SEARCH: 'search',
  VALIDATE: 'validate',
  PEEK: 'peek',
  EXTRACT_ROOT: 'extract-root',
  HEAPIFY: 'heapify',
  ENQUEUE: 'enqueue',
  DEQUEUE: 'dequeue',
  TRIE_INSERT: 'trie-insert',
  TRIE_SEARCH: 'trie-search',
  TRIE_PREFIX: 'trie-prefix',
  RANGE_QUERY: 'range-query',
  PREFIX_QUERY: 'prefix-query',
  POINT_UPDATE: 'point-update',
  HASH_INSERT: 'hash-insert',
  HASH_SEARCH: 'hash-search',
  HASH_DELETE: 'hash-delete',
});

export const StudioFamily = Object.freeze({
  BINARY_TREE: 'binary-tree',
  BST: 'bst',
  AVL: 'avl',
  RED_BLACK: 'red-black',
  HEAP: 'heap',
  TRIE: 'trie',
  RANGE_QUERY: 'range-query',
  HASHING: 'hashing',
});

export function isValidInt32(n) {
  return Number.isInteger(n) && n >= TREE_LIMITS.INT32_MIN && n <= TREE_LIMITS.INT32_MAX;
}

export function createEmptyTreeStats() {
  return {
    comparisons: 0,
    nodeVisits: 0,
    rotations: 0,
    recolorings: 0,
    swaps: 0,
    allocations: 0,
    releases: 0,
    collisions: 0,
    probes: 0,
    maxRecursionDepth: 0,
  };
}

export function createTreeOperationResult({
  ok = true,
  operation = TreeOperationType.INIT,
  value = null,
  found = null,
  output = null,
  message = '',
  error = null,
  stats = createEmptyTreeStats(),
} = {}) {
  return {
    ok,
    operation,
    value,
    found,
    output,
    message,
    error,
    stats: { ...stats },
  };
}

/**
 * Parse comma/whitespace-separated level-order tokens (e.g. "50, 30, 70, 20, 40, null, 80").
 * Rejects orphan nodes and malformed integers.
 */
export function parseLevelOrderInput(raw, maxNodes = TREE_LIMITS.MAX_BINARY_NODES) {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Tree input must be a string.', tokens: [] };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, tokens: [] };
  }
  const parts = trimmed.split(/[\s,]+/).filter(Boolean);
  const tokens = [];
  let nonNullCount = 0;

  for (let i = 0; i < parts.length; i += 1) {
    const p = parts[i].toLowerCase();
    if (p === 'null' || p === 'nil' || p === '#') {
      if (i === 0 && parts.length > 1) {
        return { ok: false, error: 'Root cannot be null when child tokens are present.', tokens: [] };
      }
      tokens.push(null);
    } else {
      if (!/^-?\d+$/.test(parts[i])) {
        return { ok: false, error: `Invalid integer token "${parts[i]}".`, tokens: [] };
      }
      const num = Number(parts[i]);
      if (!isValidInt32(num)) {
        return { ok: false, error: `Integer "${parts[i]}" exceeds 32-bit signed range.`, tokens: [] };
      }
      nonNullCount += 1;
      if (nonNullCount > maxNodes) {
        return {
          ok: false,
          error: `Browser visualization limit is ${maxNodes} nodes (got ${nonNullCount}).`,
          tokens: [],
        };
      }
      tokens.push(num);
    }
  }

  // Validate level-order topology: no orphan children under null parents
  if (tokens.length > 0 && tokens[0] !== null) {
    const queue = [0];
    let idx = 1;
    let qPos = 0;
    while (qPos < queue.length && idx < tokens.length) {
      queue.shift();
      if (idx < tokens.length) {
        if (tokens[idx] !== null) queue.push(idx);
        idx += 1;
      }
      if (idx < tokens.length) {
        if (tokens[idx] !== null) queue.push(idx);
        idx += 1;
      }
    }
    while (idx < tokens.length) {
      if (tokens[idx] !== null) {
        return {
          ok: false,
          error: `Orphan node "${tokens[idx]}" at position ${idx} has no valid parent.`,
          tokens: [],
        };
      }
      idx += 1;
    }
  }

  return { ok: true, tokens };
}

/**
 * Parse comma/whitespace-separated integer list.
 */
export function parseIntegerArrayInput(raw, maxItems = TREE_LIMITS.MAX_FENWICK_ARRAY) {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Input must be a string.', values: [] };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, values: [] };
  const parts = trimmed.split(/[\s,]+/).filter(Boolean);
  if (parts.length > maxItems) {
    return {
      ok: false,
      error: `Browser visualization limit is ${maxItems} elements (got ${parts.length}).`,
      values: [],
    };
  }
  const values = [];
  for (const part of parts) {
    if (!/^-?\d+$/.test(part)) {
      return { ok: false, error: `Invalid integer "${part}".`, values: [] };
    }
    const num = Number(part);
    if (!isValidInt32(num)) {
      return { ok: false, error: `Integer "${part}" exceeds 32-bit signed range.`, values: [] };
    }
    values.push(num);
  }
  return { ok: true, values };
}

/**
 * Validate lowercase ASCII word for Trie operations.
 * Empty string is only allowed when allowEmpty=true (for prefix matching).
 */
export function validateTrieWord(word, { allowEmpty = false, maxLength = 20 } = {}) {
  if (typeof word !== 'string') {
    return { ok: false, error: 'Word must be a string.', value: '' };
  }
  const trimmed = word.trim();
  if (!trimmed) {
    if (allowEmpty) return { ok: true, value: '' };
    return { ok: false, error: 'Word cannot be empty.', value: '' };
  }
  if (trimmed.length > maxLength) {
    return { ok: false, error: `Word length exceeds ${maxLength} characters.`, value: '' };
  }
  if (!/^[a-z]+$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Only lowercase ASCII letters (a-z) are supported across all 5 languages.',
      value: '',
    };
  }
  return { ok: true, value: trimmed };
}
