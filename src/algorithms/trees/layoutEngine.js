/**
 * @file layoutEngine.js
 * Deterministic, reusable hierarchical tree layout engine for Phase 04.
 * Supports Binary Trees, BST, AVL, Red-Black, Heaps, Tries, and Segment Trees.
 */

const NODE_RADIUS = 24;
const LEVEL_HEIGHT = 86;
const PADDING_X = 48;
const PADDING_Y = 48;

const layoutCache = new Map();
const MAX_CACHE_SIZE = 200;

function computeTopologySignature(snapshot) {
  if (!snapshot || !snapshot.rootId) return 'empty';
  const parts = [snapshot.kind, snapshot.rootId];
  for (const n of snapshot.nodes) {
    if (n.children) {
      const childKeys = Object.entries(n.children)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([ch, cid]) => `${ch}:${cid}`)
        .join(',');
      parts.push(`${n.id}[${childKeys}]`);
    } else {
      parts.push(`${n.id}(${n.leftId || ''},${n.rightId || ''})`);
    }
  }
  return parts.join('|');
}

/**
 * Compute non-overlapping (x, y) coordinates and edges for any tree snapshot.
 * @param {object} snapshot
 * @returns {{ width: number, height: number, positions: Record<string, {x: number, y: number, depth: number}>, edges: Array<{id: string, fromId: string, toId: string, x1: number, y1: number, x2: number, y2: number, label?: string, side?: string}> }}
 */
export function computeTreeLayout(snapshot) {
  if (!snapshot || !snapshot.rootId || !snapshot.nodes || snapshot.nodes.length === 0) {
    return {
      width: 640,
      height: 320,
      nodeRadius: NODE_RADIUS,
      positions: {},
      edges: [],
    };
  }

  const sig = computeTopologySignature(snapshot);
  if (layoutCache.has(sig)) {
    return layoutCache.get(sig);
  }

  const nodeById = new Map();
  for (const n of snapshot.nodes) {
    nodeById.set(n.id, n);
  }

  const positions = {};
  const edges = [];
  let maxDepth = 0;
  let slotX = 0;

  const isTrie = snapshot.kind === 'trie';

  if (isTrie) {
    const placeTrie = (nodeId, depth) => {
      const node = nodeById.get(nodeId);
      if (!node) return slotX;
      if (depth > maxDepth) maxDepth = depth;
      const entries = node.children
        ? Object.entries(node.children).sort(([a], [b]) => a.localeCompare(b))
        : [];
      if (entries.length === 0) {
        const x = slotX++;
        positions[nodeId] = { x, y: depth, depth };
        return x;
      }
      const childXs = [];
      for (const [ch, childId] of entries) {
        const cx = placeTrie(childId, depth + 1);
        childXs.push(cx);
        edges.push({
          id: `${nodeId}->${childId}`,
          fromId: nodeId,
          toId: childId,
          label: ch,
        });
      }
      const midX = (childXs[0] + childXs[childXs.length - 1]) / 2;
      positions[nodeId] = { x: midX, y: depth, depth };
      return midX;
    };
    placeTrie(snapshot.rootId, 0);
  } else {
    // In-order slot assignment for binary-like trees guarantees zero horizontal overlap
    const visited = new Set();
    const assignBinary = (nodeId, depth) => {
      if (!nodeId || visited.has(nodeId)) return;
      const node = nodeById.get(nodeId);
      if (!node) return;
      visited.add(nodeId);
      if (depth > maxDepth) maxDepth = depth;

      if (node.leftId && nodeById.has(node.leftId)) {
        assignBinary(node.leftId, depth + 1);
        edges.push({
          id: `${nodeId}->${node.leftId}`,
          fromId: nodeId,
          toId: node.leftId,
          side: 'left',
        });
      }

      const x = slotX++;
      positions[nodeId] = { x, y: depth, depth };

      if (node.rightId && nodeById.has(node.rightId)) {
        assignBinary(node.rightId, depth + 1);
        edges.push({
          id: `${nodeId}->${node.rightId}`,
          fromId: nodeId,
          toId: node.rightId,
          side: 'right',
        });
      }
    };
    assignBinary(snapshot.rootId, 0);
  }

  const totalSlots = Math.max(1, slotX);
  const slotSpacing = totalSlots > 15 ? 46 : totalSlots > 9 ? 56 : 68;
  const contentWidth = Math.max(520, (totalSlots - 1) * slotSpacing + PADDING_X * 2);
  const contentHeight = Math.max(280, maxDepth * LEVEL_HEIGHT + PADDING_Y * 2);

  // Center tree horizontally when small
  const usedSpan = (totalSlots - 1) * slotSpacing;
  const offsetX = (contentWidth - usedSpan) / 2;

  const pixelPositions = {};
  for (const [id, pos] of Object.entries(positions)) {
    pixelPositions[id] = {
      x: Math.round(offsetX + pos.x * slotSpacing),
      y: Math.round(PADDING_Y + pos.y * LEVEL_HEIGHT),
      depth: pos.depth,
    };
  }

  const pixelEdges = edges.map((e) => {
    const p1 = pixelPositions[e.fromId];
    const p2 = pixelPositions[e.toId];
    return {
      ...e,
      x1: p1?.x ?? 0,
      y1: p1?.y ?? 0,
      x2: p2?.x ?? 0,
      y2: p2?.y ?? 0,
    };
  });

  const result = {
    width: contentWidth,
    height: contentHeight,
    nodeRadius: NODE_RADIUS,
    positions: pixelPositions,
    edges: pixelEdges,
  };

  if (layoutCache.size >= MAX_CACHE_SIZE) {
    const firstKey = layoutCache.keys().next().value;
    layoutCache.delete(firstKey);
  }
  layoutCache.set(sig, result);

  return result;
}
