/**
 * @file invariants.js
 * Structural invariant validators for all Phase 04 tree data structures.
 */

/**
 * Validate general binary tree structural integrity:
 * - Unique node IDs
 * - Valid left/right references
 * - No cycles
 * - All nodes in state.nodes are reachable from rootId
 */
export function validateBinaryTreeInvariants(state) {
  if (!state || !state.nodes) {
    return { valid: false, error: 'Missing tree state.' };
  }
  if (!state.rootId) {
    if (state.nodes.size !== 0) {
      return { valid: false, error: 'Tree has null rootId but non-empty nodes map.' };
    }
    return { valid: true, error: null };
  }
  if (!state.nodes.has(state.rootId)) {
    return { valid: false, error: `Root node "${state.rootId}" does not exist.` };
  }

  const visited = new Set();
  const stack = [state.rootId];
  while (stack.length > 0) {
    const id = stack.pop();
    if (visited.has(id)) {
      return { valid: false, error: `Cycle detected at node "${id}".` };
    }
    visited.add(id);
    const node = state.nodes.get(id);
    if (!node) {
      return { valid: false, error: `Missing referenced node "${id}".` };
    }
    if (node.leftId !== null) {
      if (!state.nodes.has(node.leftId)) {
        return { valid: false, error: `Node "${id}" references missing left child "${node.leftId}".` };
      }
      stack.push(node.leftId);
    }
    if (node.rightId !== null) {
      if (!state.nodes.has(node.rightId)) {
        return { valid: false, error: `Node "${id}" references missing right child "${node.rightId}".` };
      }
      stack.push(node.rightId);
    }
  }

  if (visited.size !== state.nodes.size) {
    return {
      valid: false,
      error: `Orphan nodes detected: ${state.nodes.size - visited.size} unreachable node(s).`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Validate strict BST ordering using complete subtree [min, max] bounds.
 */
export function validateBstInvariants(state) {
  const base = validateBinaryTreeInvariants(state);
  if (!base.valid) return base;
  if (!state.rootId) return { valid: true, error: null };

  const check = (nodeId, minVal, maxVal) => {
    if (!nodeId) return { valid: true, error: null };
    const node = state.nodes.get(nodeId);
    if (minVal !== null && node.value <= minVal) {
      return {
        valid: false,
        error: `BST violation at ${node.value}: must be > ${minVal}.`,
        violatingNodeId: nodeId,
      };
    }
    if (maxVal !== null && node.value >= maxVal) {
      return {
        valid: false,
        error: `BST violation at ${node.value}: must be < ${maxVal}.`,
        violatingNodeId: nodeId,
      };
    }
    const leftRes = check(node.leftId, minVal, node.value);
    if (!leftRes.valid) return leftRes;
    return check(node.rightId, node.value, maxVal);
  };

  return check(state.rootId, null, null);
}

/**
 * Validate AVL invariants: BST ordering + accurate heights + balance factors in [-1, 1].
 */
export function validateAvlInvariants(state) {
  const bst = validateBstInvariants(state);
  if (!bst.valid) return bst;
  if (!state.rootId) return { valid: true, error: null };

  const checkHeight = (nodeId) => {
    if (!nodeId) return { valid: true, height: -1 };
    const node = state.nodes.get(nodeId);
    const l = checkHeight(node.leftId);
    if (!l.valid) return l;
    const r = checkHeight(node.rightId);
    if (!r.valid) return r;

    const expectedHeight = 1 + Math.max(l.height, r.height);
    const expectedBf = l.height - r.height;
    if (node.height !== expectedHeight) {
      return {
        valid: false,
        error: `AVL height mismatch at ${node.value}: expected ${expectedHeight}, got ${node.height}.`,
      };
    }
    if (Math.abs(expectedBf) > 1) {
      return {
        valid: false,
        error: `AVL balance factor violation at ${node.value}: bf = ${expectedBf}.`,
      };
    }
    return { valid: true, height: expectedHeight };
  };

  const res = checkHeight(state.rootId);
  return { valid: res.valid, error: res.error || null };
}

/**
 * Validate Red-Black Tree invariants:
 * 1. BST ordering
 * 2. Root is BLACK
 * 3. No RED node has a RED child
 * 4. Every root-to-null path has equal black height
 */
export function validateRedBlackInvariants(state) {
  const bst = validateBstInvariants(state);
  if (!bst.valid) return bst;
  if (!state.rootId) return { valid: true, error: null };

  const root = state.nodes.get(state.rootId);
  if (root.color !== 'BLACK') {
    return { valid: false, error: `Red-Black violation: root (${root.value}) must be BLACK.` };
  }

  const checkRb = (nodeId) => {
    if (!nodeId) return { valid: true, blackHeight: 1 };
    const node = state.nodes.get(nodeId);
    if (node.color !== 'RED' && node.color !== 'BLACK') {
      return { valid: false, error: `Invalid color "${node.color}" at node ${node.value}.` };
    }
    if (node.color === 'RED') {
      if (node.leftId && state.nodes.get(node.leftId).color === 'RED') {
        return { valid: false, error: `Adjacent RED nodes: ${node.value} -> ${state.nodes.get(node.leftId).value}.` };
      }
      if (node.rightId && state.nodes.get(node.rightId).color === 'RED') {
        return { valid: false, error: `Adjacent RED nodes: ${node.value} -> ${state.nodes.get(node.rightId).value}.` };
      }
    }
    const leftRes = checkRb(node.leftId);
    if (!leftRes.valid) return leftRes;
    const rightRes = checkRb(node.rightId);
    if (!rightRes.valid) return rightRes;
    if (leftRes.blackHeight !== rightRes.blackHeight) {
      return {
        valid: false,
        error: `Black-height mismatch at ${node.value}: left=${leftRes.blackHeight}, right=${rightRes.blackHeight}.`,
      };
    }
    return {
      valid: true,
      blackHeight: leftRes.blackHeight + (node.color === 'BLACK' ? 1 : 0),
    };
  };

  const res = checkRb(state.rootId);
  return { valid: res.valid, error: res.error || null };
}

/**
 * Validate Min-Heap or Max-Heap property on array-backed heap.
 */
export function validateHeapInvariants(items, isMin = true) {
  for (let i = 0; i < items.length; i += 1) {
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    const pVal = typeof items[i] === 'object' ? items[i].priority : items[i];
    if (left < items.length) {
      const lVal = typeof items[left] === 'object' ? items[left].priority : items[left];
      if (isMin ? pVal > lVal : pVal < lVal) {
        return { valid: false, error: `Heap violation between index ${i} (${pVal}) and ${left} (${lVal}).` };
      }
    }
    if (right < items.length) {
      const rVal = typeof items[right] === 'object' ? items[right].priority : items[right];
      if (isMin ? pVal > rVal : pVal < rVal) {
        return { valid: false, error: `Heap violation between index ${i} (${pVal}) and ${right} (${rVal}).` };
      }
    }
  }
  return { valid: true, error: null };
}
