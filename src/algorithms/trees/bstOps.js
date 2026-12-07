/**
 * @file bstOps.js
 * Genuine Binary Search Tree operations: Insertion, Deletion (inorder successor), Searching, Validation.
 * Policy: Unique keys (duplicates are rejected clearly without mutating the tree).
 */

import {
  TREE_LIMITS,
  TreeNodeVisualState,
  TreeOperationType,
  createEmptyTreeStats,
  createTreeOperationResult,
  isValidInt32,
} from './contracts.js';
import { cloneTreeState, createTreeNode } from './nodeModel.js';
import { buildTreeFrame, capFrames } from './frameBuilder.js';

function pushFrame(frames, params) {
  frames.push(buildTreeFrame({ stepIndex: frames.length, ...params }));
}

export function runBstInsert(prevState, rawValue, algorithmId = 'bst-insertion') {
  const value = Number(rawValue);
  if (!isValidInt32(value)) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.INSERT,
        error: 'Value must be a 32-bit signed integer.',
      }),
    };
  }
  if (prevState.nodes.size >= TREE_LIMITS.MAX_BINARY_NODES) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.INSERT,
        error: `Visualization limit reached (${TREE_LIMITS.MAX_BINARY_NODES} nodes).`,
      }),
    };
  }

  const state = cloneTreeState(prevState);
  state.kind = 'bst';
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};

  if (!state.rootId) {
    const rootNode = createTreeNode(state.nextNumericId++, value);
    state.nodes.set(rootNode.id, rootNode);
    state.rootId = rootNode.id;
    state.size = state.nodes.size;
    stats.allocations += 1;
    nodeStates[rootNode.id] = TreeNodeVisualState.INSERTED;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.INSERT,
      state,
      description: `Inserted ${value} as the root of the empty BST.`,
      codeLine: 2,
      stats,
      nodeStates,
    });
    return {
      frames: capFrames(frames),
      nextState: state,
      result: createTreeOperationResult({
        ok: true,
        operation: TreeOperationType.INSERT,
        value,
        message: `Inserted ${value} as root.`,
        stats,
      }),
    };
  }

  let currId = state.rootId;
  let parentId = null;
  let goLeft = false;

  while (currId) {
    const curr = state.nodes.get(currId);
    stats.nodeVisits += 1;
    stats.comparisons += 1;
    nodeStates[currId] = TreeNodeVisualState.CURRENT;

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.INSERT,
      state,
      description: `Compare ${value} with node ${curr.value}.`,
      codeLine: 4,
      stats,
      nodeStates,
      edgeStates,
    });

    if (value === curr.value) {
      nodeStates[currId] = TreeNodeVisualState.MATCHED;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.INSERT,
        state,
        description: `Duplicate key ${value} rejected (BST uses unique-key policy).`,
        codeLine: 5,
        stats,
        nodeStates,
        edgeStates,
      });
      return {
        frames: capFrames(frames),
        nextState: prevState,
        result: createTreeOperationResult({
          ok: false,
          operation: TreeOperationType.INSERT,
          value,
          error: `Duplicate key ${value} already exists in BST.`,
          stats,
        }),
      };
    }

    nodeStates[currId] = TreeNodeVisualState.VISITED;
    parentId = currId;
    if (value < curr.value) {
      goLeft = true;
      if (curr.leftId) edgeStates[`${currId}->${curr.leftId}`] = 'active';
      currId = curr.leftId;
    } else {
      goLeft = false;
      if (curr.rightId) edgeStates[`${currId}->${curr.rightId}`] = 'active';
      currId = curr.rightId;
    }
  }

  const newNode = createTreeNode(state.nextNumericId++, value, { parentId });
  state.nodes.set(newNode.id, newNode);
  const parent = state.nodes.get(parentId);
  if (goLeft) parent.leftId = newNode.id;
  else parent.rightId = newNode.id;
  state.size = state.nodes.size;
  stats.allocations += 1;

  nodeStates[newNode.id] = TreeNodeVisualState.INSERTED;
  edgeStates[`${parentId}->${newNode.id}`] = 'active';

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.INSERT,
    state,
    description: `Inserted ${value} as ${goLeft ? 'left' : 'right'} child of ${parent.value}.`,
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
      operation: TreeOperationType.INSERT,
      value,
      message: `Inserted ${value}.`,
      stats,
    }),
  };
}

export function runBstSearch(state, rawValue, algorithmId = 'bst-searching') {
  const value = Number(rawValue);
  if (!isValidInt32(value)) {
    return {
      frames: [],
      nextState: state,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.SEARCH,
        error: 'Search key must be a 32-bit signed integer.',
      }),
    };
  }

  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};

  let currId = state.rootId;
  while (currId) {
    const curr = state.nodes.get(currId);
    stats.nodeVisits += 1;
    stats.comparisons += 1;
    nodeStates[currId] = TreeNodeVisualState.CURRENT;

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.SEARCH,
      state,
      description: `Compare target ${value} with ${curr.value}.`,
      codeLine: 3,
      stats,
      nodeStates,
      edgeStates,
    });

    if (value === curr.value) {
      nodeStates[currId] = TreeNodeVisualState.MATCHED;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.SEARCH,
        state,
        description: `Found ${value} at address ${curr.address}.`,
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
          operation: TreeOperationType.SEARCH,
          value,
          found: true,
          message: `Found ${value}.`,
          stats,
        }),
      };
    }

    nodeStates[currId] = TreeNodeVisualState.VISITED;
    if (value < curr.value) {
      if (curr.leftId) edgeStates[`${currId}->${curr.leftId}`] = 'active';
      currId = curr.leftId;
    } else {
      if (curr.rightId) edgeStates[`${currId}->${curr.rightId}`] = 'active';
      currId = curr.rightId;
    }
  }

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.SEARCH,
    state,
    description: `Key ${value} not found in BST.`,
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
      operation: TreeOperationType.SEARCH,
      value,
      found: false,
      message: `${value} not found.`,
      stats,
    }),
  };
}

export function runBstDelete(prevState, rawValue, algorithmId = 'bst-deletion') {
  const value = Number(rawValue);
  if (!isValidInt32(value)) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.DELETE,
        error: 'Delete key must be a 32-bit signed integer.',
      }),
    };
  }

  const state = cloneTreeState(prevState);
  state.kind = 'bst';
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};

  if (!state.rootId) {
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.DELETE,
      state,
      description: `Cannot delete ${value}: BST is empty.`,
      codeLine: 1,
      stats,
    });
    return {
      frames,
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.DELETE,
        value,
        found: false,
        error: 'BST is empty.',
        stats,
      }),
    };
  }

  let currId = state.rootId;
  while (currId) {
    const curr = state.nodes.get(currId);
    stats.nodeVisits += 1;
    stats.comparisons += 1;
    nodeStates[currId] = TreeNodeVisualState.CURRENT;

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.DELETE,
      state,
      description: `Locate ${value}: visiting ${curr.value}.`,
      codeLine: 3,
      stats,
      nodeStates,
      edgeStates,
    });

    if (value === curr.value) break;
    nodeStates[currId] = TreeNodeVisualState.VISITED;
    if (value < curr.value) {
      if (curr.leftId) edgeStates[`${currId}->${curr.leftId}`] = 'active';
      currId = curr.leftId;
    } else {
      if (curr.rightId) edgeStates[`${currId}->${curr.rightId}`] = 'active';
      currId = curr.rightId;
    }
  }

  if (!currId) {
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.DELETE,
      state,
      description: `Key ${value} not found; no deletion performed.`,
      codeLine: 4,
      stats,
      nodeStates,
      edgeStates,
    });
    return {
      frames: capFrames(frames),
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.DELETE,
        value,
        found: false,
        error: `Key ${value} not found in BST.`,
        stats,
      }),
    };
  }

  const target = state.nodes.get(currId);
  nodeStates[currId] = TreeNodeVisualState.PENDING_DELETION;
  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.DELETE,
    state,
    description: `Found ${value} for deletion.`,
    codeLine: 5,
    stats,
    nodeStates,
    edgeStates,
  });

  const replaceParentLink = (oldId, newId) => {
    const oldNode = state.nodes.get(oldId);
    if (!oldNode.parentId) {
      state.rootId = newId;
    } else {
      const p = state.nodes.get(oldNode.parentId);
      if (p.leftId === oldId) p.leftId = newId;
      else p.rightId = newId;
    }
    if (newId) {
      state.nodes.get(newId).parentId = oldNode.parentId;
    }
  };

  if (!target.leftId && !target.rightId) {
    // Case 1: Leaf node
    replaceParentLink(currId, null);
    state.nodes.delete(currId);
    stats.releases += 1;
    state.size = state.nodes.size;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.DELETE,
      state,
      description: `Deleted leaf node ${value}.`,
      codeLine: 6,
      stats,
    });
  } else if (!target.leftId || !target.rightId) {
    // Case 2: One child
    const childId = target.leftId || target.rightId;
    replaceParentLink(currId, childId);
    state.nodes.delete(currId);
    stats.releases += 1;
    state.size = state.nodes.size;
    nodeStates[childId] = TreeNodeVisualState.MATCHED;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.DELETE,
      state,
      description: `Replaced single-child node ${value} with child ${state.nodes.get(childId).value}.`,
      codeLine: 7,
      stats,
      nodeStates,
    });
  } else {
    // Case 3: Two children -> Inorder Successor (minimum in right subtree)
    let succId = target.rightId;
    while (state.nodes.get(succId).leftId) {
      stats.nodeVisits += 1;
      nodeStates[succId] = TreeNodeVisualState.DISCOVERED;
      succId = state.nodes.get(succId).leftId;
    }
    const succ = state.nodes.get(succId);
    nodeStates[succId] = TreeNodeVisualState.MATCHED;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.DELETE,
      state,
      description: `Two-child deletion: found inorder successor ${succ.value}.`,
      codeLine: 9,
      stats,
      nodeStates,
    });

    const succVal = succ.value;
    // Unlink successor (successor has no leftId)
    replaceParentLink(succId, succ.rightId);
    state.nodes.delete(succId);
    stats.releases += 1;

    target.value = succVal;
    state.size = state.nodes.size;
    nodeStates[currId] = TreeNodeVisualState.INSERTED;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.DELETE,
      state,
      description: `Copied inorder successor ${succVal} into node and released successor.`,
      codeLine: 10,
      stats,
      nodeStates,
    });
  }

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.DELETE,
      value,
      found: true,
      message: `Deleted ${value}.`,
      stats,
    }),
  };
}

export function runBstValidate(state, algorithmId = 'bst-validation') {
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.VALIDATE,
    state,
    description: 'Validating BST property using full subtree [min, max] bounds.',
    codeLine: 1,
    stats,
  });

  const validate = (nodeId, minBound, maxBound) => {
    if (!nodeId) return { valid: true };
    const node = state.nodes.get(nodeId);
    stats.nodeVisits += 1;
    stats.comparisons += 1;
    nodeStates[nodeId] = TreeNodeVisualState.CURRENT;

    const minLabel = minBound === null ? '-∞' : minBound;
    const maxLabel = maxBound === null ? '+∞' : maxBound;
    const okMin = minBound === null || node.value > minBound;
    const okMax = maxBound === null || node.value < maxBound;

    if (!okMin || !okMax) {
      nodeStates[nodeId] = TreeNodeVisualState.IMBALANCED;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.VALIDATE,
        state,
        description: `BST violation at ${node.value}: expected strictly within (${minLabel}, ${maxLabel}).`,
        codeLine: 3,
        stats,
        nodeStates,
        edgeStates,
      });
      return { valid: false, violatingValue: node.value };
    }

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.VALIDATE,
      state,
      description: `Node ${node.value} satisfies (${minLabel}, ${maxLabel}).`,
      codeLine: 4,
      stats,
      nodeStates,
      edgeStates,
    });

    nodeStates[nodeId] = TreeNodeVisualState.COMPLETED;

    if (node.leftId) edgeStates[`${nodeId}->${node.leftId}`] = 'active';
    const leftRes = validate(node.leftId, minBound, node.value);
    if (!leftRes.valid) return leftRes;

    if (node.rightId) edgeStates[`${nodeId}->${node.rightId}`] = 'active';
    return validate(node.rightId, node.value, maxBound);
  };

  const res = validate(state.rootId, null, null);

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.VALIDATE,
      found: res.valid,
      value: res.valid ? 1 : 0,
      message: res.valid ? 'Valid BST.' : `Invalid BST at ${res.violatingValue}.`,
      stats,
    }),
  };
}
