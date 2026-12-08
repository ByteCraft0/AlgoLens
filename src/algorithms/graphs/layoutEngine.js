/**
 * @file layoutEngine.js
 * Deterministic Graph Layout Engine (Circular, Layered DAG, Grid, Force-Directed) & Edge Geometry.
 */

export const CANVAS_BOUNDS = Object.freeze({
  WIDTH: 820,
  HEIGHT: 460,
  PADDING: 64,
  NODE_RADIUS: 22,
});

export function computeGraphLayout(graph, mode = graph?.layoutMode || 'circular') {
  const vertices = graph?.vertices || [];
  const edges = graph?.edges || [];
  const positions = {};

  if (vertices.length === 0) return positions;

  // Respect explicit user-dragged positions if mode is 'manual' and all vertices have coords
  if (mode === 'manual') {
    let allPresent = true;
    for (const v of vertices) {
      if (graph.positions?.[v]) {
        positions[v] = { ...graph.positions[v] };
      } else {
        allPresent = false;
      }
    }
    if (allPresent) return positions;
  }

  const cx = CANVAS_BOUNDS.WIDTH / 2;
  const cy = CANVAS_BOUNDS.HEIGHT / 2;
  const rx = CANVAS_BOUNDS.WIDTH / 2 - CANVAS_BOUNDS.PADDING;
  const ry = CANVAS_BOUNDS.HEIGHT / 2 - CANVAS_BOUNDS.PADDING;

  if (mode === 'grid') {
    const cols = Math.ceil(Math.sqrt(vertices.length));
    const rows = Math.ceil(vertices.length / cols);
    const cellW = (CANVAS_BOUNDS.WIDTH - CANVAS_BOUNDS.PADDING * 2) / Math.max(1, cols - 1);
    const cellH = (CANVAS_BOUNDS.HEIGHT - CANVAS_BOUNDS.PADDING * 2) / Math.max(1, rows - 1);
    vertices.forEach((v, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      positions[v] = {
        x: cols === 1 ? cx : CANVAS_BOUNDS.PADDING + col * cellW,
        y: rows === 1 ? cy : CANVAS_BOUNDS.PADDING + row * cellH,
      };
    });
    return positions;
  }

  if (mode === 'layered') {
    const indeg = new Map(vertices.map((v) => [v, 0]));
    const out = new Map(vertices.map((v) => [v, []]));
    for (const e of edges) {
      if (out.has(e.u) && indeg.has(e.v)) {
        out.get(e.u).push(e.v);
        indeg.set(e.v, indeg.get(e.v) + 1);
      }
    }
    const level = new Map(vertices.map((v) => [v, 0]));
    const queue = vertices.filter((v) => indeg.get(v) === 0);
    const visited = new Set(queue);
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      for (const v of out.get(u) || []) {
        level.set(v, Math.max(level.get(v), level.get(u) + 1));
        indeg.set(v, indeg.get(v) - 1);
        if (indeg.get(v) <= 0 && !visited.has(v)) {
          visited.add(v);
          queue.push(v);
        }
      }
    }
    // Fallback for any cycle vertices not visited
    vertices.forEach((v, i) => {
      if (!visited.has(v)) level.set(v, i % Math.max(2, Math.ceil(vertices.length / 2)));
    });
    const layers = new Map();
    for (const v of vertices) {
      const l = level.get(v) || 0;
      if (!layers.has(l)) layers.set(l, []);
      layers.get(l).push(v);
    }
    const maxLevel = Math.max(1, ...Array.from(layers.keys()));
    for (const [l, nodes] of layers.entries()) {
      const x =
        layers.size === 1
          ? cx
          : CANVAS_BOUNDS.PADDING + (l / maxLevel) * (CANVAS_BOUNDS.WIDTH - CANVAS_BOUNDS.PADDING * 2);
      nodes.forEach((v, idx) => {
        const y =
          nodes.length === 1
            ? cy
            : CANVAS_BOUNDS.PADDING +
              ((idx + 0.5) / nodes.length) * (CANVAS_BOUNDS.HEIGHT - CANVAS_BOUNDS.PADDING * 2);
        positions[v] = { x, y };
      });
    }
    return positions;
  }

  // Default circular layout with existing manual overrides preserved if provided
  vertices.forEach((v, idx) => {
    if (graph.positions?.[v]) {
      positions[v] = { ...graph.positions[v] };
    } else {
      const angle = (2 * Math.PI * idx) / vertices.length - Math.PI / 2;
      positions[v] = {
        x: Math.round(cx + Math.min(rx, ry * 1.35) * Math.cos(angle)),
        y: Math.round(cy + ry * Math.sin(angle)),
      };
    }
  });

  if (mode === 'force' && vertices.length > 1) {
    // Deterministic seeded relaxation (30 iterations)
    const k = Math.sqrt((CANVAS_BOUNDS.WIDTH * CANVAS_BOUNDS.HEIGHT) / vertices.length) * 0.72;
    for (let iter = 0; iter < 30; iter++) {
      const disp = Object.fromEntries(vertices.map((v) => [v, { x: 0, y: 0 }]));
      for (let i = 0; i < vertices.length; i++) {
        for (let j = i + 1; j < vertices.length; j++) {
          const u = vertices[i];
          const v = vertices[j];
          const dx = positions[u].x - positions[v].x;
          const dy = positions[u].y - positions[v].y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const rep = (k * k) / dist;
          disp[u].x += (dx / dist) * rep;
          disp[u].y += (dy / dist) * rep;
          disp[v].x -= (dx / dist) * rep;
          disp[v].y -= (dy / dist) * rep;
        }
      }
      for (const e of edges) {
        if (!positions[e.u] || !positions[e.v] || e.u === e.v) continue;
        const dx = positions[e.u].x - positions[e.v].x;
        const dy = positions[e.u].y - positions[e.v].y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const att = (dist * dist) / k;
        disp[e.u].x -= (dx / dist) * att;
        disp[e.u].y -= (dy / dist) * att;
        disp[e.v].x += (dx / dist) * att;
        disp[e.v].y += (dy / dist) * att;
      }
      const step = 10 * (1 - iter / 32);
      for (const v of vertices) {
        const len = Math.max(1, Math.hypot(disp[v].x, disp[v].y));
        positions[v].x = Math.max(
          CANVAS_BOUNDS.PADDING,
          Math.min(CANVAS_BOUNDS.WIDTH - CANVAS_BOUNDS.PADDING, positions[v].x + (disp[v].x / len) * Math.min(len, step))
        );
        positions[v].y = Math.max(
          CANVAS_BOUNDS.PADDING,
          Math.min(CANVAS_BOUNDS.HEIGHT - CANVAS_BOUNDS.PADDING, positions[v].y + (disp[v].y / len) * Math.min(len, step))
        );
      }
    }
  }

  return positions;
}

export function computeEdgeGeometry(fromPos, toPos, { directed = false, reverseExists = false, selfLoop = false } = {}) {
  if (!fromPos || !toPos) return null;
  if (selfLoop) {
    const r = CANVAS_BOUNDS.NODE_RADIUS;
    const path = `M ${fromPos.x - r * 0.5} ${fromPos.y - r * 0.85} C ${fromPos.x - 38} ${fromPos.y - 68}, ${fromPos.x + 38} ${fromPos.y - 68}, ${fromPos.x + r * 0.5} ${fromPos.y - r * 0.85}`;
    return { path, labelX: fromPos.x, labelY: fromPos.y - 58 };
  }
  const dx = toPos.x - fromPos.x;
  const dy = toPos.y - fromPos.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / dist;
  const uy = dy / dist;
  const r = CANVAS_BOUNDS.NODE_RADIUS;

  const startX = fromPos.x + ux * r;
  const startY = fromPos.y + uy * r;
  const endOffset = directed ? r + 6 : r;
  const endX = toPos.x - ux * endOffset;
  const endY = toPos.y - uy * endOffset;

  if (reverseExists) {
    const nx = -uy;
    const ny = ux;
    const curve = 26;
    const ctrlX = (startX + endX) / 2 + nx * curve;
    const ctrlY = (startY + endY) / 2 + ny * curve;
    return {
      path: `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`,
      labelX: (startX + 2 * ctrlX + endX) / 4,
      labelY: (startY + 2 * ctrlY + endY) / 4,
    };
  }

  return {
    path: `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`,
    labelX: (startX + endX) / 2,
    labelY: (startY + endY) / 2 - 8,
  };
}
