/**
 * @file consistentHashing.js
 * Deterministic Distributed Consistent Hashing simulation engine for P05 Laboratory 03.
 * Includes virtual nodes, ring wraparound, collision handling, and modulo-hashing baseline.
 */

export const RING_MODULO = 4294967296; // 2^32
export const MAX_RING_SERVERS = 24;
export const MAX_RING_KEYS = 400;
export const MAX_VNODES_PER_SERVER = 64;

const SERVER_PALETTE = [
  '#22D3EE', // cyan
  '#34D399', // emerald
  '#FBBF24', // amber
  '#A78BFA', // violet
  '#F472B6', // pink
  '#60A5FA', // blue
  '#FB923C', // orange
  '#4ADE80', // green
];

/**
 * Deterministic 32-bit FNV-1a hash with avalanche mixing.
 * @param {string} input
 * @returns {number} unsigned 32-bit integer in [0, 2^32 - 1]
 */
export function hashRingPosition(input) {
  const str = String(input ?? '');
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Murmur-style finalizer for better bit dispersion on short strings like "S1#0"
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

export class ConsistentHashRing {
  constructor(virtualNodesPerServer = 4) {
    this.virtualNodesPerServer = Math.max(1, Math.min(MAX_VNODES_PER_SERVER, Math.floor(Number(virtualNodesPerServer) || 4)));
    this.servers = new Map(); // serverId -> { id, color, vnodeCount }
    this.ring = []; // sorted array of { hash, serverId, vnodeId }
    this.colorCursor = 0;
  }

  setVirtualNodes(count) {
    const clamped = Math.max(1, Math.min(MAX_VNODES_PER_SERVER, Math.floor(Number(count) || 4)));
    this.virtualNodesPerServer = clamped;
    const existingIds = Array.from(this.servers.keys());
    const colors = new Map(Array.from(this.servers.values()).map((s) => [s.id, s.color]));
    this.servers.clear();
    this.ring = [];
    for (const id of existingIds) {
      this.addServer(id, clamped, colors.get(id));
    }
  }

  addServer(rawId, vnodeCount = this.virtualNodesPerServer, explicitColor = null) {
    const id = String(rawId ?? '').trim();
    if (!id) return { valid: false, reason: 'Server ID cannot be empty.' };
    if (this.servers.has(id)) return { valid: false, reason: `Server "${id}" already exists.` };
    if (this.servers.size >= MAX_RING_SERVERS) {
      return { valid: false, reason: `Server limit (${MAX_RING_SERVERS}) reached.` };
    }

    const color = explicitColor || SERVER_PALETTE[this.colorCursor % SERVER_PALETTE.length];
    this.colorCursor += 1;
    const vCount = Math.max(1, Math.min(MAX_VNODES_PER_SERVER, Math.floor(Number(vnodeCount) || this.virtualNodesPerServer)));
    this.servers.set(id, { id, color, vnodeCount: vCount });

    for (let i = 0; i < vCount; i += 1) {
      const vnodeId = `${id}#${i}`;
      const hash = hashRingPosition(vnodeId);
      this.ring.push({ hash, serverId: id, vnodeId });
    }

    // Deterministic sort: hash asc, then vnodeId asc for exact collision tie-breaking
    this.ring.sort((a, b) => (a.hash !== b.hash ? a.hash - b.hash : a.vnodeId.localeCompare(b.vnodeId)));

    return { valid: true, serverId: id, color };
  }

  removeServer(serverId) {
    if (!this.servers.has(serverId)) return { valid: false, reason: `Server "${serverId}" not found.` };
    this.servers.delete(serverId);
    this.ring = this.ring.filter((entry) => entry.serverId !== serverId);
    return { valid: true, serverId };
  }

  /**
   * Clockwise successor lookup with wraparound.
   * Returns null when no servers exist on the ring.
   */
  assignKey(rawKey) {
    if (this.ring.length === 0) return null;
    const key = String(rawKey ?? '');
    const keyHash = hashRingPosition(key);

    // Binary search for first vnode with hash >= keyHash
    let lo = 0;
    let hi = this.ring.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.ring[mid].hash >= keyHash) hi = mid;
      else lo = mid + 1;
    }
    const target = lo < this.ring.length ? this.ring[lo] : this.ring[0];
    return {
      key,
      keyHash,
      serverId: target.serverId,
      vnodeId: target.vnodeId,
      vnodeHash: target.hash,
      wrappedAround: lo === this.ring.length,
    };
  }

  /**
   * Compute ownership ranges (fraction of 2^32 ring owned by each server).
   */
  getOwnershipRanges() {
    const owned = new Map();
    for (const id of this.servers.keys()) owned.set(id, 0);
    if (this.ring.length === 0) return owned;

    for (let i = 0; i < this.ring.length; i += 1) {
      const cur = this.ring[i];
      const prev = i === 0 ? this.ring[this.ring.length - 1] : this.ring[i - 1];
      const span =
        i === 0
          ? RING_MODULO - prev.hash + cur.hash
          : cur.hash - prev.hash;
      owned.set(cur.serverId, (owned.get(cur.serverId) || 0) + span);
    }
    for (const [id, span] of owned.entries()) {
      owned.set(id, Number(((span / RING_MODULO) * 100).toFixed(2)));
    }
    return owned;
  }

  analyzeKeys(keys = []) {
    const serverIds = Array.from(this.servers.keys());
    const perServerCount = new Map(serverIds.map((id) => [id, 0]));
    const assignments = [];

    for (const k of keys.slice(0, MAX_RING_KEYS)) {
      const res = this.assignKey(k);
      if (res) {
        assignments.push(res);
        perServerCount.set(res.serverId, (perServerCount.get(res.serverId) || 0) + 1);
      } else {
        assignments.push({ key: k, keyHash: hashRingPosition(k), serverId: null, vnodeId: null, wrappedAround: false });
      }
    }

    const counts = Array.from(perServerCount.values());
    const minLoad = counts.length > 0 ? Math.min(...counts) : 0;
    const maxLoad = counts.length > 0 ? Math.max(...counts) : 0;
    const mean = counts.length > 0 ? counts.reduce((s, v) => s + v, 0) / counts.length : 0;
    const variance =
      counts.length > 0 ? counts.reduce((s, v) => s + (v - mean) ** 2, 0) / counts.length : 0;
    const stdDev = Number(Math.sqrt(variance).toFixed(2));

    return {
      totalKeys: assignments.length,
      serverCount: serverIds.length,
      vnodeCount: this.ring.length,
      assignments,
      perServerCount: Object.fromEntries(perServerCount),
      ownershipPercent: Object.fromEntries(this.getOwnershipRanges()),
      minLoad,
      maxLoad,
      stdDev,
    };
  }
}

/**
 * Modulo hashing baseline: hash(key) % sortedServers.length
 */
export function assignKeysModulo(keys = [], serverIds = []) {
  if (!Array.isArray(serverIds) || serverIds.length === 0) {
    return keys.map((k) => ({ key: k, serverId: null }));
  }
  const n = serverIds.length;
  return keys.slice(0, MAX_RING_KEYS).map((k) => {
    const h = hashRingPosition(k);
    return { key: k, serverId: serverIds[h % n] };
  });
}

/**
 * Compare key remapping between two server topologies for both Consistent Hashing and Modulo Hashing.
 */
export function compareRedistribution({
  keys = [],
  beforeServers = [],
  afterServers = [],
  virtualNodes = 4,
}) {
  const ringBefore = new ConsistentHashRing(virtualNodes);
  for (const s of beforeServers) ringBefore.addServer(s);
  const resBefore = ringBefore.analyzeKeys(keys);

  const ringAfter = new ConsistentHashRing(virtualNodes);
  for (const s of afterServers) ringAfter.addServer(s);
  const resAfter = ringAfter.analyzeKeys(keys);

  let ringMoved = 0;
  const movedKeys = [];
  for (let i = 0; i < resBefore.assignments.length; i += 1) {
    const b = resBefore.assignments[i];
    const a = resAfter.assignments[i];
    if (b.serverId !== a.serverId) {
      ringMoved += 1;
      movedKeys.push({ key: b.key, from: b.serverId, to: a.serverId });
    }
  }

  const modBefore = assignKeysModulo(keys, beforeServers);
  const modAfter = assignKeysModulo(keys, afterServers);
  let modMoved = 0;
  for (let i = 0; i < modBefore.length; i += 1) {
    if (modBefore[i].serverId !== modAfter[i].serverId) modMoved += 1;
  }

  const total = resBefore.assignments.length;
  return {
    totalKeys: total,
    consistentHashing: {
      movedCount: ringMoved,
      movedPercent: total > 0 ? Number(((ringMoved / total) * 100).toFixed(1)) : 0,
      movedKeys,
      before: resBefore,
      after: resAfter,
    },
    moduloHashing: {
      movedCount: modMoved,
      movedPercent: total > 0 ? Number(((modMoved / total) * 100).toFixed(1)) : 0,
    },
  };
}

export function generateBoundedKeys(count = 40, prefix = 'user') {
  const n = Math.max(1, Math.min(MAX_RING_KEYS, Math.floor(Number(count) || 40)));
  const out = [];
  for (let i = 1; i <= n; i += 1) {
    out.push(`${prefix}:${i}`);
  }
  return out;
}

export const HASH_RING_PRESETS = Object.freeze([
  {
    id: 'add-server',
    label: 'Add Node (S4 Joins)',
    beforeServers: ['node-a', 'node-b', 'node-c'],
    afterServers: ['node-a', 'node-b', 'node-c', 'node-d'],
    virtualNodes: 4,
    keyCount: 48,
  },
  {
    id: 'remove-server',
    label: 'Node Failure (node-b Leaves)',
    beforeServers: ['node-a', 'node-b', 'node-c', 'node-d'],
    afterServers: ['node-a', 'node-c', 'node-d'],
    virtualNodes: 4,
    keyCount: 48,
  },
  {
    id: 'increase-vnodes',
    label: 'High Virtual Nodes (24 vnodes)',
    beforeServers: ['node-a', 'node-b', 'node-c'],
    afterServers: ['node-a', 'node-b', 'node-c', 'node-d'],
    virtualNodes: 24,
    keyCount: 60,
  },
  {
    id: 'compare-redistribution',
    label: 'Modulo vs Ring (60 Keys)',
    beforeServers: ['cache-1', 'cache-2', 'cache-3'],
    afterServers: ['cache-1', 'cache-2', 'cache-3', 'cache-4'],
    virtualNodes: 8,
    keyCount: 60,
  },
]);
