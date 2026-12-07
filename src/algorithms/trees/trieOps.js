/**
 * @file trieOps.js
 * Genuine Prefix Tree (Trie) operations: Insertion, Exact Search, Prefix Matching.
 * Contract: Lowercase ASCII letters [a-z] only; empty prefix returns all stored words in sorted order.
 */

import {
  TREE_LIMITS,
  TreeNodeVisualState,
  TreeOperationType,
  createEmptyTreeStats,
  createTreeOperationResult,
  validateTrieWord,
} from './contracts.js';
import { cloneTreeState, createTreeNode } from './nodeModel.js';
import { buildTreeFrame, capFrames } from './frameBuilder.js';

function pushFrame(frames, params) {
  frames.push(buildTreeFrame({ stepIndex: frames.length, ...params }));
}

export function buildInitialTrieState(words = []) {
  const nodes = new Map();
  const root = createTreeNode(1, 'ROOT', { char: '∅', isTerminal: false, children: {} });
  nodes.set(root.id, root);
  let state = {
    kind: 'trie',
    nodes,
    rootId: root.id,
    size: 1,
    nextNumericId: 2,
  };
  for (const w of words) {
    const res = runTrieInsert(state, w);
    if (res.result.ok) state = res.nextState;
  }
  return state;
}

export function runTrieInsert(prevState, rawWord, algorithmId = 'trie-insertion') {
  const check = validateTrieWord(rawWord, { allowEmpty: false });
  if (!check.ok) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.TRIE_INSERT,
        error: check.error,
      }),
    };
  }
  const word = check.value;
  if (prevState.nodes.size + word.length > TREE_LIMITS.MAX_TRIE_NODES) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.TRIE_INSERT,
        error: `Trie visualization limit (${TREE_LIMITS.MAX_TRIE_NODES} nodes) would be exceeded.`,
      }),
    };
  }

  const state = cloneTreeState(prevState);
  state.kind = 'trie';
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = { [state.rootId]: TreeNodeVisualState.ROOT };
  const edgeStates = {};

  let currId = state.rootId;
  for (let i = 0; i < word.length; i += 1) {
    const ch = word[i];
    const curr = state.nodes.get(currId);
    stats.nodeVisits += 1;

    if (!curr.children[ch]) {
      const child = createTreeNode(state.nextNumericId++, ch, {
        parentId: currId,
        char: ch,
        isTerminal: false,
        children: {},
      });
      state.nodes.set(child.id, child);
      curr.children[ch] = child.id;
      state.size = state.nodes.size;
      stats.allocations += 1;
      nodeStates[child.id] = TreeNodeVisualState.INSERTED;
      edgeStates[`${currId}->${child.id}`] = 'active';
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.TRIE_INSERT,
        state,
        description: `Created node for '${ch}' (prefix "${word.slice(0, i + 1)}").`,
        codeLine: 4,
        stats,
        nodeStates,
        edgeStates,
      });
    } else {
      const nextId = curr.children[ch];
      nodeStates[nextId] = TreeNodeVisualState.VISITED;
      edgeStates[`${currId}->${nextId}`] = 'active';
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.TRIE_INSERT,
        state,
        description: `Reused existing edge '${ch}' (prefix "${word.slice(0, i + 1)}").`,
        codeLine: 3,
        stats,
        nodeStates,
        edgeStates,
      });
    }
    currId = curr.children[ch];
  }

  const endNode = state.nodes.get(currId);
  endNode.isTerminal = true;
  nodeStates[currId] = TreeNodeVisualState.MATCHED;
  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.TRIE_INSERT,
    state,
    description: `Marked terminal node for complete word "${word}".`,
    codeLine: 7,
    stats,
    nodeStates,
    edgeStates,
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.TRIE_INSERT,
      value: word,
      message: `Inserted "${word}".`,
      stats,
    }),
  };
}

export function runTrieSearch(state, rawWord, algorithmId = 'trie-searching') {
  const check = validateTrieWord(rawWord, { allowEmpty: false });
  if (!check.ok) {
    return {
      frames: [],
      nextState: state,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.TRIE_SEARCH,
        error: check.error,
      }),
    };
  }
  const word = check.value;
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = { [state.rootId]: TreeNodeVisualState.ROOT };
  const edgeStates = {};

  let currId = state.rootId;
  for (let i = 0; i < word.length; i += 1) {
    const ch = word[i];
    const curr = state.nodes.get(currId);
    stats.nodeVisits += 1;
    stats.comparisons += 1;
    const nextId = curr.children?.[ch];
    if (!nextId) {
      nodeStates[currId] = TreeNodeVisualState.IMBALANCED;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.TRIE_SEARCH,
        state,
        description: `Missing edge '${ch}': "${word}" is not in the Trie.`,
        codeLine: 4,
        stats,
        nodeStates,
        edgeStates,
      });
      return {
        frames: capFrames(frames),
        nextState: state,
        result: createTreeOperationResult({
          ok: true,
          operation: TreeOperationType.TRIE_SEARCH,
          value: word,
          found: false,
          message: `"${word}" not found (missing '${ch}').`,
          stats,
        }),
      };
    }
    edgeStates[`${currId}->${nextId}`] = 'active';
    nodeStates[nextId] = TreeNodeVisualState.CURRENT;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.TRIE_SEARCH,
      state,
      description: `Matched '${ch}' → prefix "${word.slice(0, i + 1)}".`,
      codeLine: 5,
      stats,
      nodeStates,
      edgeStates,
    });
    nodeStates[nextId] = TreeNodeVisualState.VISITED;
    currId = nextId;
  }

  const endNode = state.nodes.get(currId);
  const found = Boolean(endNode.isTerminal);
  nodeStates[currId] = found ? TreeNodeVisualState.MATCHED : TreeNodeVisualState.DISCOVERED;
  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.TRIE_SEARCH,
    state,
    description: found
      ? `Exact word "${word}" found (terminal node).`
      : `"${word}" exists only as a prefix (non-terminal node).`,
    codeLine: 7,
    stats,
    nodeStates,
    edgeStates,
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.TRIE_SEARCH,
      value: word,
      found,
      message: found ? `Found "${word}".` : `"${word}" is a prefix only.`,
      stats,
    }),
  };
}

export function runTriePrefixMatch(state, rawPrefix, algorithmId = 'trie-prefix-matching') {
  const check = validateTrieWord(rawPrefix, { allowEmpty: true });
  if (!check.ok) {
    return {
      frames: [],
      nextState: state,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.TRIE_PREFIX,
        error: check.error,
      }),
    };
  }
  const prefix = check.value;
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = { [state.rootId]: TreeNodeVisualState.ROOT };
  const edgeStates = {};
  const matches = [];

  let currId = state.rootId;
  for (let i = 0; i < prefix.length; i += 1) {
    const ch = prefix[i];
    const curr = state.nodes.get(currId);
    stats.nodeVisits += 1;
    const nextId = curr.children?.[ch];
    if (!nextId) {
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.TRIE_PREFIX,
        state,
        description: `Prefix "${prefix}" not found at '${ch}'.`,
        codeLine: 4,
        stats,
        nodeStates,
        edgeStates,
        output: [],
      });
      return {
        frames: capFrames(frames),
        nextState: state,
        result: createTreeOperationResult({
          ok: true,
          operation: TreeOperationType.TRIE_PREFIX,
          value: prefix,
          found: false,
          output: [],
          message: `No words with prefix "${prefix}".`,
          stats,
        }),
      };
    }
    edgeStates[`${currId}->${nextId}`] = 'matched';
    nodeStates[nextId] = TreeNodeVisualState.CURRENT;
    currId = nextId;
  }

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.TRIE_PREFIX,
    state,
    description: `Reached prefix node "${prefix || '∅'}"; collecting words in lexicographical order.`,
    codeLine: 5,
    stats,
    nodeStates,
    edgeStates,
  });

  const dfsCollect = (nodeId, pathStr) => {
    const node = state.nodes.get(nodeId);
    stats.nodeVisits += 1;
    if (node.isTerminal) {
      matches.push(pathStr);
      nodeStates[nodeId] = TreeNodeVisualState.MATCHED;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.TRIE_PREFIX,
        state,
        description: `Collected matching word "${pathStr}".`,
        codeLine: 7,
        stats,
        nodeStates,
        edgeStates,
        output: matches,
      });
    }
    const keys = Object.keys(node.children || {}).sort();
    for (const ch of keys) {
      const cid = node.children[ch];
      edgeStates[`${nodeId}->${cid}`] = 'active';
      dfsCollect(cid, pathStr + ch);
    }
  };

  dfsCollect(currId, prefix);

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.TRIE_PREFIX,
      value: prefix,
      found: matches.length > 0,
      output: matches,
      message: `Matches for "${prefix}": [${matches.join(', ')}]`,
      stats,
    }),
  };
}
