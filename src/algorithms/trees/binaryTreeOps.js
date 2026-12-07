/**
 * @file binaryTreeOps.js
 * Genuine Binary Tree algorithms (Preorder, Inorder, Postorder, Level-Order, Height, Diameter)
 * with recursion stack frames, queue visualization, and O(n) diameter path tracking.
 */

import {
  TreeNodeVisualState,
  TreeOperationType,
  createEmptyTreeStats,
  createTreeOperationResult,
} from './contracts.js';
import { buildTreeFrame, capFrames } from './frameBuilder.js';

function pushFrame(frames, params) {
  frames.push(buildTreeFrame({ stepIndex: frames.length, ...params }));
}

export function runPreorderTraversal(state, algorithmId = 'binary-tree-preorder') {
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};
  const visitOrder = {};
  const output = [];
  const stack = [];

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.PREORDER,
    state,
    description: state.rootId ? 'Starting Preorder traversal (Root → Left → Right).' : 'Empty tree: Preorder traversal produces [].',
    codeLine: 1,
    stats,
  });

  const dfs = (nodeId, depth, pending) => {
    if (!nodeId) return;
    const node = state.nodes.get(nodeId);
    if (!node) return;
    stats.nodeVisits += 1;
    stats.maxRecursionDepth = Math.max(stats.maxRecursionDepth, depth);
    stack.push({ nodeId, value: node.value, depth, pending });

    nodeStates[nodeId] = TreeNodeVisualState.CURRENT;
    output.push(node.value);
    visitOrder[nodeId] = output.length;

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.PREORDER,
      state,
      description: `Visit node ${node.value} (order #${output.length}) at depth ${depth}.`,
      codeLine: 3,
      stats,
      nodeStates,
      edgeStates,
      visitOrder,
      output,
      recursionStack: stack,
    });

    nodeStates[nodeId] = TreeNodeVisualState.VISITED;

    if (node.leftId) {
      edgeStates[`${nodeId}->${node.leftId}`] = 'active';
      stack[stack.length - 1].pending = 'left';
      dfs(node.leftId, depth + 1, 'visit');
    }
    if (node.rightId) {
      edgeStates[`${nodeId}->${node.rightId}`] = 'active';
      stack[stack.length - 1].pending = 'right';
      dfs(node.rightId, depth + 1, 'visit');
    }

    stack.pop();
    nodeStates[nodeId] = TreeNodeVisualState.COMPLETED;
  };

  dfs(state.rootId, 1, 'root');

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.PREORDER,
    state,
    description: `Preorder traversal complete: [${output.join(', ')}].`,
    codeLine: 6,
    stats,
    nodeStates,
    edgeStates,
    visitOrder,
    output,
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.PREORDER,
      output,
      message: `Preorder: [${output.join(', ')}]`,
      stats,
    }),
  };
}

export function runInorderTraversal(state, algorithmId = 'binary-tree-inorder') {
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};
  const visitOrder = {};
  const output = [];
  const stack = [];

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.INORDER,
    state,
    description: state.rootId ? 'Starting Inorder traversal (Left → Root → Right).' : 'Empty tree: Inorder traversal produces [].',
    codeLine: 1,
    stats,
  });

  const dfs = (nodeId, depth) => {
    if (!nodeId) return;
    const node = state.nodes.get(nodeId);
    if (!node) return;
    stats.maxRecursionDepth = Math.max(stats.maxRecursionDepth, depth);
    stack.push({ nodeId, value: node.value, depth, pending: 'left' });
    nodeStates[nodeId] = TreeNodeVisualState.DISCOVERED;

    if (node.leftId) {
      edgeStates[`${nodeId}->${node.leftId}`] = 'active';
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.INORDER,
        state,
        description: `Descend left from ${node.value} (depth ${depth}).`,
        codeLine: 2,
        stats,
        nodeStates,
        edgeStates,
        visitOrder,
        output,
        recursionStack: stack,
      });
      dfs(node.leftId, depth + 1);
    }

    stats.nodeVisits += 1;
    output.push(node.value);
    visitOrder[nodeId] = output.length;
    nodeStates[nodeId] = TreeNodeVisualState.CURRENT;
    stack[stack.length - 1].pending = 'visit';

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.INORDER,
      state,
      description: `Visit node ${node.value} (order #${output.length}).`,
      codeLine: 3,
      stats,
      nodeStates,
      edgeStates,
      visitOrder,
      output,
      recursionStack: stack,
    });

    nodeStates[nodeId] = TreeNodeVisualState.VISITED;

    if (node.rightId) {
      edgeStates[`${nodeId}->${node.rightId}`] = 'active';
      stack[stack.length - 1].pending = 'right';
      dfs(node.rightId, depth + 1);
    }

    stack.pop();
    nodeStates[nodeId] = TreeNodeVisualState.COMPLETED;
  };

  dfs(state.rootId, 1);

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.INORDER,
    state,
    description: `Inorder traversal complete: [${output.join(', ')}].`,
    codeLine: 6,
    stats,
    nodeStates,
    edgeStates,
    visitOrder,
    output,
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.INORDER,
      output,
      message: `Inorder: [${output.join(', ')}]`,
      stats,
    }),
  };
}

export function runPostorderTraversal(state, algorithmId = 'binary-tree-postorder') {
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};
  const visitOrder = {};
  const output = [];
  const stack = [];

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.POSTORDER,
    state,
    description: state.rootId ? 'Starting Postorder traversal (Left → Right → Root).' : 'Empty tree: Postorder traversal produces [].',
    codeLine: 1,
    stats,
  });

  const dfs = (nodeId, depth) => {
    if (!nodeId) return;
    const node = state.nodes.get(nodeId);
    if (!node) return;
    stats.maxRecursionDepth = Math.max(stats.maxRecursionDepth, depth);
    stack.push({ nodeId, value: node.value, depth, pending: 'left' });
    nodeStates[nodeId] = TreeNodeVisualState.DISCOVERED;

    if (node.leftId) {
      edgeStates[`${nodeId}->${node.leftId}`] = 'active';
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.POSTORDER,
        state,
        description: `Descend left from ${node.value} (depth ${depth}).`,
        codeLine: 2,
        stats,
        nodeStates,
        edgeStates,
        visitOrder,
        output,
        recursionStack: stack,
      });
      dfs(node.leftId, depth + 1);
    }

    if (node.rightId) {
      edgeStates[`${nodeId}->${node.rightId}`] = 'active';
      stack[stack.length - 1].pending = 'right';
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.POSTORDER,
        state,
        description: `Descend right from ${node.value} (depth ${depth}).`,
        codeLine: 3,
        stats,
        nodeStates,
        edgeStates,
        visitOrder,
        output,
        recursionStack: stack,
      });
      dfs(node.rightId, depth + 1);
    }

    stats.nodeVisits += 1;
    output.push(node.value);
    visitOrder[nodeId] = output.length;
    nodeStates[nodeId] = TreeNodeVisualState.CURRENT;
    stack[stack.length - 1].pending = 'visit';

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.POSTORDER,
      state,
      description: `Visit node ${node.value} (order #${output.length}) after both subtrees.`,
      codeLine: 4,
      stats,
      nodeStates,
      edgeStates,
      visitOrder,
      output,
      recursionStack: stack,
    });

    stack.pop();
    nodeStates[nodeId] = TreeNodeVisualState.COMPLETED;
  };

  dfs(state.rootId, 1);

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.POSTORDER,
    state,
    description: `Postorder traversal complete: [${output.join(', ')}].`,
    codeLine: 6,
    stats,
    nodeStates,
    edgeStates,
    visitOrder,
    output,
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.POSTORDER,
      output,
      message: `Postorder: [${output.join(', ')}]`,
      stats,
    }),
  };
}

export function runLevelOrderTraversal(state, algorithmId = 'binary-tree-level-order') {
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};
  const visitOrder = {};
  const output = [];

  if (!state.rootId) {
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.LEVEL_ORDER,
      state,
      description: 'Empty tree: Level-Order traversal produces [].',
      codeLine: 1,
      stats,
    });
    return {
      frames,
      nextState: state,
      result: createTreeOperationResult({
        ok: true,
        operation: TreeOperationType.LEVEL_ORDER,
        output: [],
        message: 'Level-Order: []',
        stats,
      }),
    };
  }

  const queue = [state.rootId];
  nodeStates[state.rootId] = TreeNodeVisualState.DISCOVERED;

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.LEVEL_ORDER,
    state,
    description: `Enqueue root ${state.nodes.get(state.rootId).value}.`,
    codeLine: 2,
    stats,
    nodeStates,
    queueIds: [...queue],
  });

  while (queue.length > 0) {
    const currId = queue.shift();
    const node = state.nodes.get(currId);
    if (!node) continue;

    stats.nodeVisits += 1;
    output.push(node.value);
    visitOrder[currId] = output.length;
    nodeStates[currId] = TreeNodeVisualState.CURRENT;

    if (node.leftId) {
      queue.push(node.leftId);
      nodeStates[node.leftId] = TreeNodeVisualState.DISCOVERED;
      edgeStates[`${currId}->${node.leftId}`] = 'active';
    }
    if (node.rightId) {
      queue.push(node.rightId);
      nodeStates[node.rightId] = TreeNodeVisualState.DISCOVERED;
      edgeStates[`${currId}->${node.rightId}`] = 'active';
    }

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.LEVEL_ORDER,
      state,
      description: `Dequeue & visit ${node.value} (order #${output.length}); enqueue children.`,
      codeLine: 5,
      stats,
      nodeStates,
      edgeStates,
      visitOrder,
      output,
      queueIds: [...queue],
    });

    nodeStates[currId] = TreeNodeVisualState.COMPLETED;
  }

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.LEVEL_ORDER,
    state,
    description: `Level-Order traversal complete: [${output.join(', ')}].`,
    codeLine: 8,
    stats,
    nodeStates,
    edgeStates,
    visitOrder,
    output,
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.LEVEL_ORDER,
      output,
      message: `Level-Order: [${output.join(', ')}]`,
      stats,
    }),
  };
}

export function runBinaryTreeHeight(state, algorithmId = 'binary-tree-height') {
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};
  const stack = [];

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.HEIGHT,
    state,
    description: 'Computing edge-based tree height (empty = -1, leaf = 0).',
    codeLine: 1,
    stats,
  });

  const computeHeight = (nodeId, depth) => {
    if (!nodeId) return -1;
    const node = state.nodes.get(nodeId);
    if (!node) return -1;
    stats.nodeVisits += 1;
    stats.maxRecursionDepth = Math.max(stats.maxRecursionDepth, depth);
    stack.push({ nodeId, value: node.value, depth, pending: 'children', returnVal: null });
    nodeStates[nodeId] = TreeNodeVisualState.CURRENT;

    if (node.leftId) edgeStates[`${nodeId}->${node.leftId}`] = 'active';
    const lh = computeHeight(node.leftId, depth + 1);
    if (node.rightId) edgeStates[`${nodeId}->${node.rightId}`] = 'active';
    const rh = computeHeight(node.rightId, depth + 1);

    const h = 1 + Math.max(lh, rh);
    stack[stack.length - 1].returnVal = h;
    nodeStates[nodeId] = TreeNodeVisualState.COMPLETED;

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.HEIGHT,
      state,
      description: `Node ${node.value}: leftH=${lh}, rightH=${rh} → height=${h}.`,
      codeLine: 4,
      stats,
      nodeStates,
      edgeStates,
      recursionStack: stack,
    });

    stack.pop();
    return h;
  };

  const height = computeHeight(state.rootId, 1);

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.HEIGHT,
    state,
    description: `Tree height = ${height} edge(s).`,
    codeLine: 5,
    stats,
    nodeStates,
    edgeStates,
    output: [height],
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.HEIGHT,
      value: height,
      output: [height],
      message: `Tree Height: ${height}`,
      stats,
    }),
  };
}

export function runBinaryTreeDiameter(state, algorithmId = 'binary-tree-diameter') {
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};
  const stack = [];

  let bestDiameter = 0;
  let bestPathNodes = [];

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.DIAMETER,
    state,
    description: 'Computing O(n) tree diameter (longest path in edges between any two nodes).',
    codeLine: 1,
    stats,
  });

  // Returns { height, pathToDeepest } where pathToDeepest goes from nodeId down to deepest leaf
  const dfs = (nodeId, depth) => {
    if (!nodeId) return { height: -1, path: [] };
    const node = state.nodes.get(nodeId);
    if (!node) return { height: -1, path: [] };

    stats.nodeVisits += 1;
    stats.maxRecursionDepth = Math.max(stats.maxRecursionDepth, depth);
    stack.push({ nodeId, value: node.value, depth, pending: 'children', returnVal: null });
    nodeStates[nodeId] = TreeNodeVisualState.CURRENT;

    const left = dfs(node.leftId, depth + 1);
    const right = dfs(node.rightId, depth + 1);

    const localDiameter = left.height + right.height + 2;
    const h = 1 + Math.max(left.height, right.height);

    if (localDiameter > bestDiameter) {
      bestDiameter = localDiameter;
      bestPathNodes = [...[...left.path].reverse(), nodeId, ...right.path];
    }

    const bestDown = left.height >= right.height ? left.path : right.path;
    stack[stack.length - 1].returnVal = `h=${h}, d=${bestDiameter}`;
    nodeStates[nodeId] = TreeNodeVisualState.VISITED;

    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.DIAMETER,
      state,
      description: `Node ${node.value}: local path = ${localDiameter}, best diameter = ${bestDiameter}.`,
      codeLine: 5,
      stats,
      nodeStates,
      edgeStates,
      recursionStack: stack,
    });

    stack.pop();
    return { height: h, path: [nodeId, ...bestDown] };
  };

  dfs(state.rootId, 1);

  for (const id of bestPathNodes) {
    nodeStates[id] = TreeNodeVisualState.MATCHED;
  }
  for (let i = 0; i + 1 < bestPathNodes.length; i += 1) {
    const a = bestPathNodes[i];
    const b = bestPathNodes[i + 1];
    edgeStates[`${a}->${b}`] = 'matched';
    edgeStates[`${b}->${a}`] = 'matched';
  }

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.DIAMETER,
    state,
    description: `Tree diameter = ${bestDiameter} edge(s).`,
    codeLine: 7,
    stats,
    nodeStates,
    edgeStates,
    output: [bestDiameter],
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.DIAMETER,
      value: bestDiameter,
      output: [bestDiameter],
      message: `Tree Diameter: ${bestDiameter}`,
      stats,
    }),
  };
}
