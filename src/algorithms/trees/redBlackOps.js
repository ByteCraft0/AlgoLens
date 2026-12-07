/**
 * @file redBlackOps.js
 * Genuine Red-Black Tree Insertion and Balancing (recoloring + rotations + black root).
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

function rbRotateLeft(state, xId) {
  const x = state.nodes.get(xId);
  const yId = x.rightId;
  const y = state.nodes.get(yId);
  const t2Id = y.leftId;

  x.rightId = t2Id;
  if (t2Id) state.nodes.get(t2Id).parentId = xId;

  y.parentId = x.parentId;
  if (!x.parentId) state.rootId = yId;
  else {
    const p = state.nodes.get(x.parentId);
    if (p.leftId === xId) p.leftId = yId;
    else p.rightId = yId;
  }

  y.leftId = xId;
  x.parentId = yId;
}

function rbRotateRight(state, yId) {
  const y = state.nodes.get(yId);
  const xId = y.leftId;
  const x = state.nodes.get(xId);
  const t2Id = x.rightId;

  y.leftId = t2Id;
  if (t2Id) state.nodes.get(t2Id).parentId = yId;

  x.parentId = y.parentId;
  if (!y.parentId) state.rootId = xId;
  else {
    const p = state.nodes.get(y.parentId);
    if (p.leftId === yId) p.leftId = xId;
    else p.rightId = xId;
  }

  x.rightId = yId;
  y.parentId = xId;
}

export function runRedBlackInsert(prevState, rawValue, algorithmId = 'red-black-tree-insertion') {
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
  state.kind = 'red-black';
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};

  if (!state.rootId) {
    const root = createTreeNode(state.nextNumericId++, value, { color: 'BLACK' });
    state.nodes.set(root.id, root);
    state.rootId = root.id;
    state.size = 1;
    stats.allocations += 1;
    stats.recolorings += 1;
    nodeStates[root.id] = TreeNodeVisualState.INSERTED;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.INSERT,
      state,
      description: `Inserted ${value} as BLACK root.`,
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
      description: `Compare ${value} with ${curr.value} (${curr.color}).`,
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

  let zId = createTreeNode(state.nextNumericId++, value, { parentId, color: 'RED' }).id;
  const zNode = createTreeNode(state.nextNumericId - 1, value, { parentId, color: 'RED' });
  zId = zNode.id;
  state.nodes.set(zId, zNode);
  const parent = state.nodes.get(parentId);
  if (goLeft) parent.leftId = zId;
  else parent.rightId = zId;
  state.size = state.nodes.size;
  stats.allocations += 1;

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.INSERT,
    state,
    description: `Inserted RED node ${value} under ${parent.value}.`,
    codeLine: 4,
    stats,
    nodeStates: { [zId]: TreeNodeVisualState.INSERTED },
  });

  // Red-Black fixup loop
  while (zId !== state.rootId) {
    const z = state.nodes.get(zId);
    const pId = z.parentId;
    const p = pId ? state.nodes.get(pId) : null;
    if (!p || p.color !== 'RED') break;

    const gId = p.parentId;
    const g = gId ? state.nodes.get(gId) : null;
    if (!g) break;

    const pIsLeft = g.leftId === pId;
    const uId = pIsLeft ? g.rightId : g.leftId;
    const u = uId ? state.nodes.get(uId) : null;

    if (u && u.color === 'RED') {
      // Case 1: Uncle is RED -> Recolor parent, uncle, grandparent
      p.color = 'BLACK';
      u.color = 'BLACK';
      g.color = 'RED';
      stats.recolorings += 3;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.INSERT,
        state,
        description: `Case 1 (RED uncle ${u.value}): recolor parent ${p.value} & uncle BLACK, grandparent ${g.value} RED.`,
        codeLine: 7,
        stats,
        nodeStates: {
          [zId]: TreeNodeVisualState.CURRENT,
          [pId]: TreeNodeVisualState.MATCHED,
          [uId]: TreeNodeVisualState.MATCHED,
          [gId]: TreeNodeVisualState.ROTATING,
        },
      });
      zId = gId;
    } else {
      if (pIsLeft && zId === p.rightId) {
        // Case 2a: Left-Right -> Rotate Left at parent
        pushFrame(frames, {
          algorithmId,
          operation: TreeOperationType.INSERT,
          state,
          description: `Case 2 (triangle LR): rotate left at parent ${p.value}.`,
          codeLine: 9,
          stats,
          nodeStates: { [pId]: TreeNodeVisualState.ROTATING, [zId]: TreeNodeVisualState.CURRENT },
          rotationInfo: { type: 'LR', pivot: p.value },
        });
        rbRotateLeft(state, pId);
        stats.rotations += 1;
        zId = pId;
      } else if (!pIsLeft && zId === p.leftId) {
        // Case 2b: Right-Left -> Rotate Right at parent
        pushFrame(frames, {
          algorithmId,
          operation: TreeOperationType.INSERT,
          state,
          description: `Case 2 (triangle RL): rotate right at parent ${p.value}.`,
          codeLine: 10,
          stats,
          nodeStates: { [pId]: TreeNodeVisualState.ROTATING, [zId]: TreeNodeVisualState.CURRENT },
          rotationInfo: { type: 'RL', pivot: p.value },
        });
        rbRotateRight(state, pId);
        stats.rotations += 1;
        zId = pId;
      }

      // Case 3: Line -> Recolor & Rotate Grandparent
      const zNow = state.nodes.get(zId);
      const pNowId = zNow.parentId;
      const pNow = state.nodes.get(pNowId);
      const gNowId = pNow.parentId;
      const gNow = state.nodes.get(gNowId);
      pNow.color = 'BLACK';
      gNow.color = 'RED';
      stats.recolorings += 2;
      if (gNow.leftId === pNowId) {
        rbRotateRight(state, gNowId);
      } else {
        rbRotateLeft(state, gNowId);
      }
      stats.rotations += 1;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.INSERT,
        state,
        description: `Case 3: recolor ${pNow.value} BLACK, ${gNow.value} RED, and rotate at ${gNow.value}.`,
        codeLine: 12,
        stats,
        nodeStates: { [pNowId]: TreeNodeVisualState.COMPLETED, [gNowId]: TreeNodeVisualState.ROTATING },
      });
    }
  }

  const root = state.nodes.get(state.rootId);
  if (root && root.color !== 'BLACK') {
    root.color = 'BLACK';
    stats.recolorings += 1;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.INSERT,
      state,
      description: `Ensure root ${root.value} is BLACK.`,
      codeLine: 14,
      stats,
      nodeStates: { [root.id]: TreeNodeVisualState.ROOT },
    });
  }

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.INSERT,
      value,
      message: `Inserted ${value} (${stats.rotations} rotation(s), ${stats.recolorings} recoloring(s)).`,
      stats,
    }),
  };
}
