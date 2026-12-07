/**
 * @file avlOps.js
 * Genuine AVL Tree Insertion & Deletion with LL, RR, LR, RL rotations
 * and cascading deletion rebalancing.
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

function getHeight(state, id) {
  if (!id) return -1;
  return state.nodes.get(id)?.height ?? -1;
}

function updateHeightAndBf(state, id) {
  if (!id) return;
  const node = state.nodes.get(id);
  if (!node) return;
  const lh = getHeight(state, node.leftId);
  const rh = getHeight(state, node.rightId);
  node.height = 1 + Math.max(lh, rh);
  node.balanceFactor = lh - rh;
}

function rotateRight(state, yId) {
  const y = state.nodes.get(yId);
  const xId = y.leftId;
  const x = state.nodes.get(xId);
  const t2Id = x.rightId;

  x.rightId = yId;
  y.leftId = t2Id;

  x.parentId = y.parentId;
  y.parentId = xId;
  if (t2Id) state.nodes.get(t2Id).parentId = yId;

  if (!x.parentId) {
    state.rootId = xId;
  } else {
    const gp = state.nodes.get(x.parentId);
    if (gp.leftId === yId) gp.leftId = xId;
    else gp.rightId = xId;
  }

  updateHeightAndBf(state, yId);
  updateHeightAndBf(state, xId);
  return xId;
}

function rotateLeft(state, xId) {
  const x = state.nodes.get(xId);
  const yId = x.rightId;
  const y = state.nodes.get(yId);
  const t2Id = y.leftId;

  y.leftId = xId;
  x.rightId = t2Id;

  y.parentId = x.parentId;
  x.parentId = yId;
  if (t2Id) state.nodes.get(t2Id).parentId = xId;

  if (!y.parentId) {
    state.rootId = yId;
  } else {
    const gp = state.nodes.get(y.parentId);
    if (gp.leftId === xId) gp.leftId = yId;
    else gp.rightId = yId;
  }

  updateHeightAndBf(state, xId);
  updateHeightAndBf(state, yId);
  return yId;
}

function rebalanceUpward(state, startId, frames, stats, algorithmId, operation) {
  let currId = startId;
  while (currId) {
    updateHeightAndBf(state, currId);
    const node = state.nodes.get(currId);
    const bf = node.balanceFactor;
    const nextParentId = node.parentId;

    if (bf > 1) {
      const leftChild = state.nodes.get(node.leftId);
      if (leftChild && leftChild.balanceFactor < 0) {
        // LR Case
        pushFrame(frames, {
          algorithmId,
          operation,
          state,
          description: `Imbalance at ${node.value} (bf=${bf}): performing LR rotation.`,
          codeLine: 8,
          stats,
          nodeStates: { [currId]: TreeNodeVisualState.IMBALANCED, [leftChild.id]: TreeNodeVisualState.ROTATING },
          rotationInfo: { type: 'LR', pivot: node.value },
        });
        rotateLeft(state, leftChild.id);
        const newSubRoot = rotateRight(state, currId);
        stats.rotations += 2;
        pushFrame(frames, {
          algorithmId,
          operation,
          state,
          description: `Completed LR rotation; new subtree root is ${state.nodes.get(newSubRoot).value}.`,
          codeLine: 9,
          stats,
          nodeStates: { [newSubRoot]: TreeNodeVisualState.COMPLETED },
        });
      } else {
        // LL Case
        pushFrame(frames, {
          algorithmId,
          operation,
          state,
          description: `Imbalance at ${node.value} (bf=${bf}): performing LL (right) rotation.`,
          codeLine: 6,
          stats,
          nodeStates: { [currId]: TreeNodeVisualState.IMBALANCED, [node.leftId]: TreeNodeVisualState.ROTATING },
          rotationInfo: { type: 'LL', pivot: node.value },
        });
        const newSubRoot = rotateRight(state, currId);
        stats.rotations += 1;
        pushFrame(frames, {
          algorithmId,
          operation,
          state,
          description: `Completed LL rotation; new subtree root is ${state.nodes.get(newSubRoot).value}.`,
          codeLine: 7,
          stats,
          nodeStates: { [newSubRoot]: TreeNodeVisualState.COMPLETED },
        });
      }
    } else if (bf < -1) {
      const rightChild = state.nodes.get(node.rightId);
      if (rightChild && rightChild.balanceFactor > 0) {
        // RL Case
        pushFrame(frames, {
          algorithmId,
          operation,
          state,
          description: `Imbalance at ${node.value} (bf=${bf}): performing RL rotation.`,
          codeLine: 12,
          stats,
          nodeStates: { [currId]: TreeNodeVisualState.IMBALANCED, [rightChild.id]: TreeNodeVisualState.ROTATING },
          rotationInfo: { type: 'RL', pivot: node.value },
        });
        rotateRight(state, rightChild.id);
        const newSubRoot = rotateLeft(state, currId);
        stats.rotations += 2;
        pushFrame(frames, {
          algorithmId,
          operation,
          state,
          description: `Completed RL rotation; new subtree root is ${state.nodes.get(newSubRoot).value}.`,
          codeLine: 13,
          stats,
          nodeStates: { [newSubRoot]: TreeNodeVisualState.COMPLETED },
        });
      } else {
        // RR Case
        pushFrame(frames, {
          algorithmId,
          operation,
          state,
          description: `Imbalance at ${node.value} (bf=${bf}): performing RR (left) rotation.`,
          codeLine: 10,
          stats,
          nodeStates: { [currId]: TreeNodeVisualState.IMBALANCED, [node.rightId]: TreeNodeVisualState.ROTATING },
          rotationInfo: { type: 'RR', pivot: node.value },
        });
        const newSubRoot = rotateLeft(state, currId);
        stats.rotations += 1;
        pushFrame(frames, {
          algorithmId,
          operation,
          state,
          description: `Completed RR rotation; new subtree root is ${state.nodes.get(newSubRoot).value}.`,
          codeLine: 11,
          stats,
          nodeStates: { [newSubRoot]: TreeNodeVisualState.COMPLETED },
        });
      }
    }

    currId = nextParentId;
  }
}

export function runAvlInsert(prevState, rawValue, algorithmId = 'avl-tree-insertion') {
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
  state.kind = 'avl';
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};

  if (!state.rootId) {
    const root = createTreeNode(state.nextNumericId++, value, { height: 0, balanceFactor: 0 });
    state.nodes.set(root.id, root);
    state.rootId = root.id;
    state.size = 1;
    stats.allocations += 1;
    nodeStates[root.id] = TreeNodeVisualState.INSERTED;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.INSERT,
      state,
      description: `Inserted ${value} as AVL root (h=0, bf=0).`,
      codeLine: 2,
      stats,
      nodeStates,
    });
    return {
      frames: capFrames(frames),
      nextState: state,
      result: createTreeOperationResult({ ok: true, operation: TreeOperationType.INSERT, value, message: `Inserted ${value}.`, stats }),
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
      description: `Compare ${value} with ${curr.value} (bf=${curr.balanceFactor}).`,
      codeLine: 3,
      stats,
      nodeStates,
    });

    if (value === curr.value) {
      return {
        frames: capFrames(frames),
        nextState: prevState,
        result: createTreeOperationResult({
          ok: false,
          operation: TreeOperationType.INSERT,
          value,
          error: `Duplicate key ${value} rejected.`,
          stats,
        }),
      };
    }

    nodeStates[currId] = TreeNodeVisualState.VISITED;
    parentId = currId;
    if (value < curr.value) {
      goLeft = true;
      currId = curr.leftId;
    } else {
      goLeft = false;
      currId = curr.rightId;
    }
  }

  const newNode = createTreeNode(state.nextNumericId++, value, { parentId, height: 0, balanceFactor: 0 });
  state.nodes.set(newNode.id, newNode);
  const parent = state.nodes.get(parentId);
  if (goLeft) parent.leftId = newNode.id;
  else parent.rightId = newNode.id;
  state.size = state.nodes.size;
  stats.allocations += 1;

  nodeStates[newNode.id] = TreeNodeVisualState.INSERTED;
  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.INSERT,
    state,
    description: `Inserted ${value}; checking ancestor balance factors.`,
    codeLine: 5,
    stats,
    nodeStates,
  });

  rebalanceUpward(state, parentId, frames, stats, algorithmId, TreeOperationType.INSERT);

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.INSERT,
      value,
      message: `Inserted ${value} (${stats.rotations} rotation(s)).`,
      stats,
    }),
  };
}

export function runAvlDelete(prevState, rawValue, algorithmId = 'avl-tree-deletion') {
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
  state.kind = 'avl';
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};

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
      description: `Search ${value} for AVL deletion: at ${curr.value}.`,
      codeLine: 2,
      stats,
      nodeStates,
    });
    if (value === curr.value) break;
    nodeStates[currId] = TreeNodeVisualState.VISITED;
    currId = value < curr.value ? curr.leftId : curr.rightId;
  }

  if (!currId) {
    return {
      frames: capFrames(frames),
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.DELETE,
        value,
        found: false,
        error: `Key ${value} not found in AVL tree.`,
        stats,
      }),
    };
  }

  const target = state.nodes.get(currId);
  let rebalanceStartId = target.parentId;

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

  if (!target.leftId || !target.rightId) {
    const childId = target.leftId || target.rightId || null;
    replaceParentLink(currId, childId);
    state.nodes.delete(currId);
    stats.releases += 1;
    state.size = state.nodes.size;
  } else {
    let succId = target.rightId;
    while (state.nodes.get(succId).leftId) {
      succId = state.nodes.get(succId).leftId;
    }
    const succ = state.nodes.get(succId);
    target.value = succ.value;
    rebalanceStartId = succ.parentId;
    replaceParentLink(succId, succ.rightId);
    state.nodes.delete(succId);
    stats.releases += 1;
    state.size = state.nodes.size;
  }

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.DELETE,
    state,
    description: `Removed ${value}; rebalancing ancestors upward.`,
    codeLine: 5,
    stats,
  });

  if (rebalanceStartId) {
    rebalanceUpward(state, rebalanceStartId, frames, stats, algorithmId, TreeOperationType.DELETE);
  }

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.DELETE,
      value,
      found: true,
      message: `Deleted ${value} (${stats.rotations} rotation(s)).`,
      stats,
    }),
  };
}
