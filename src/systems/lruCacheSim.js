/**
 * @file lruCacheSim.js
 * Educational Application-Level LRU Cache using Hash Map + Doubly Linked List,
 * paired with a FIFO comparison policy and an independent ordered-list reference oracle.
 * Distinct from P03's CPU hardware cache simulator.
 */

export const MAX_CACHE_CAPACITY = 16;

class DllNode {
  constructor(key, value) {
    this.key = key;
    this.value = value;
    this.prev = null;
    this.next = null;
  }
}

export class LruCacheEngine {
  constructor(capacity = 4) {
    this.capacity = Math.max(0, Math.min(MAX_CACHE_CAPACITY, Math.floor(Number(capacity) || 0)));
    this.map = new Map();
    this.head = new DllNode('__HEAD__', null); // MRU sentinel
    this.tail = new DllNode('__TAIL__', null); // LRU sentinel
    this.head.next = this.tail;
    this.tail.prev = this.head;

    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
    this.operations = 0;
    this.recencyChanges = 0;
  }

  _removeNode(node) {
    if (node.prev) node.prev.next = node.next;
    if (node.next) node.next.prev = node.prev;
    node.prev = null;
    node.next = null;
  }

  _insertAtHead(node) {
    node.next = this.head.next;
    node.prev = this.head;
    this.head.next.prev = node;
    this.head.next = node;
  }

  _moveToHead(node) {
    if (this.head.next === node) return false;
    this._removeNode(node);
    this._insertAtHead(node);
    this.recencyChanges += 1;
    return true;
  }

  setCapacity(newCapacity) {
    const cap = Math.max(0, Math.min(MAX_CACHE_CAPACITY, Math.floor(Number(newCapacity) || 0)));
    this.capacity = cap;
    const evictedKeys = [];
    while (this.map.size > this.capacity) {
      const lru = this.tail.prev;
      if (lru === this.head) break;
      this._removeNode(lru);
      this.map.delete(lru.key);
      this.evictions += 1;
      evictedKeys.push(lru.key);
    }
    return evictedKeys;
  }

  get(rawKey) {
    const key = String(rawKey);
    this.operations += 1;
    const node = this.map.get(key);
    if (!node) {
      this.misses += 1;
      return {
        op: 'get',
        key,
        hit: false,
        value: null,
        evictedKey: null,
        snapshot: this.getSnapshot(),
        explanation: `GET(${key}) -> MISS (key not present).`,
      };
    }

    this.hits += 1;
    const promoted = this._moveToHead(node);
    return {
      op: 'get',
      key,
      hit: true,
      value: node.value,
      evictedKey: null,
      snapshot: this.getSnapshot(),
      explanation: promoted
        ? `GET(${key}) -> HIT (value=${node.value}), promoted to MRU.`
        : `GET(${key}) -> HIT (value=${node.value}), already at MRU.`,
    };
  }

  put(rawKey, value = rawKey) {
    const key = String(rawKey);
    this.operations += 1;

    if (this.capacity === 0) {
      this.misses += 1;
      return {
        op: 'put',
        key,
        hit: false,
        evictedKey: key,
        snapshot: this.getSnapshot(),
        explanation: `PUT(${key}, ${value}) -> capacity is 0; entry cannot be retained.`,
      };
    }

    const existing = this.map.get(key);
    if (existing) {
      this.hits += 1;
      existing.value = value;
      this._moveToHead(existing);
      return {
        op: 'put',
        key,
        hit: true,
        updated: true,
        evictedKey: null,
        snapshot: this.getSnapshot(),
        explanation: `PUT(${key}, ${value}) -> HIT (updated value and promoted to MRU).`,
      };
    }

    this.misses += 1;
    let evictedKey = null;
    if (this.map.size >= this.capacity) {
      const lru = this.tail.prev;
      if (lru && lru !== this.head) {
        this._removeNode(lru);
        this.map.delete(lru.key);
        this.evictions += 1;
        evictedKey = lru.key;
      }
    }

    const node = new DllNode(key, value);
    this.map.set(key, node);
    this._insertAtHead(node);
    this.recencyChanges += 1;

    return {
      op: 'put',
      key,
      hit: false,
      evictedKey,
      snapshot: this.getSnapshot(),
      explanation: evictedKey
        ? `PUT(${key}, ${value}) -> MISS; evicted LRU key "${evictedKey}" and inserted at MRU.`
        : `PUT(${key}, ${value}) -> MISS; inserted "${key}" at MRU.`,
    };
  }

  getSnapshot() {
    const listOrder = [];
    let cur = this.head.next;
    while (cur && cur !== this.tail) {
      listOrder.push({
        key: cur.key,
        value: cur.value,
        prevKey: cur.prev === this.head ? 'HEAD' : cur.prev?.key,
        nextKey: cur.next === this.tail ? 'TAIL' : cur.next?.key,
      });
      cur = cur.next;
    }

    const accesses = this.hits + this.misses;
    return {
      capacity: this.capacity,
      occupancy: this.map.size,
      listOrder, // MRU -> LRU
      hashEntries: Array.from(this.map.keys()),
      telemetry: {
        hits: this.hits,
        misses: this.misses,
        evictions: this.evictions,
        occupancy: this.map.size,
        capacity: this.capacity,
        hitRate: accesses > 0 ? Number(((this.hits / accesses) * 100).toFixed(1)) : null,
        operations: this.operations,
        recencyChanges: this.recencyChanges,
      },
    };
  }
}

/**
 * FIFO comparison policy on the same operation sequence.
 */
export class FifoCacheEngine {
  constructor(capacity = 4) {
    this.capacity = Math.max(0, Math.min(MAX_CACHE_CAPACITY, Math.floor(Number(capacity) || 0)));
    this.queue = [];
    this.map = new Map();
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
    this.operations = 0;
  }

  get(rawKey) {
    const key = String(rawKey);
    this.operations += 1;
    if (!this.map.has(key)) {
      this.misses += 1;
      return { hit: false, value: null };
    }
    this.hits += 1;
    return { hit: true, value: this.map.get(key) };
  }

  put(rawKey, value = rawKey) {
    const key = String(rawKey);
    this.operations += 1;
    if (this.capacity === 0) {
      this.misses += 1;
      return { hit: false, evictedKey: key };
    }
    if (this.map.has(key)) {
      this.hits += 1;
      this.map.set(key, value);
      return { hit: true, evictedKey: null };
    }
    this.misses += 1;
    let evictedKey = null;
    if (this.queue.length >= this.capacity) {
      evictedKey = this.queue.shift();
      this.map.delete(evictedKey);
      this.evictions += 1;
    }
    this.queue.push(key);
    this.map.set(key, value);
    return { hit: false, evictedKey };
  }

  getTelemetry() {
    const accesses = this.hits + this.misses;
    return {
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      occupancy: this.map.size,
      hitRate: accesses > 0 ? Number(((this.hits / accesses) * 100).toFixed(1)) : null,
      order: [...this.queue],
    };
  }
}

/**
 * Parse editable workload text such as "PUT A 1, GET A, PUT B 2, GET C".
 */
export function parseWorkloadSequence(text) {
  const tokens = String(text ?? '')
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const ops = [];
  for (const tok of tokens) {
    const parts = tok.split(/\s+/);
    const cmd = parts[0]?.toUpperCase();
    if (cmd === 'GET' && parts[1]) {
      ops.push({ op: 'get', key: parts[1] });
    } else if (cmd === 'PUT' && parts[1]) {
      ops.push({ op: 'put', key: parts[1], value: parts[2] ?? parts[1] });
    } else if (parts[0] && !['GET', 'PUT'].includes(cmd)) {
      // Shorthand key access treats bare token as PUT/access
      ops.push({ op: 'put', key: parts[0], value: parts[0] });
    }
  }
  return ops.slice(0, 120);
}

/**
 * Execute an entire workload trace on both LRU and FIFO to produce deterministic playback steps.
 */
export function runCacheWorkloadComparison(capacity, ops) {
  const lru = new LruCacheEngine(capacity);
  const fifo = new FifoCacheEngine(capacity);
  const steps = [];

  for (let i = 0; i < ops.length; i += 1) {
    const stepOp = ops[i];
    const lruRes = stepOp.op === 'get' ? lru.get(stepOp.key) : lru.put(stepOp.key, stepOp.value);
    const fifoRes = stepOp.op === 'get' ? fifo.get(stepOp.key) : fifo.put(stepOp.key, stepOp.value);
    steps.push({
      index: i,
      ...lruRes,
      fifoTelemetry: fifo.getTelemetry(),
      fifoHit: fifoRes.hit,
      fifoEvictedKey: fifoRes.evictedKey ?? null,
    });
  }

  return {
    steps,
    finalLru: lru.getSnapshot(),
    finalFifo: fifo.getTelemetry(),
  };
}

/**
 * Independent simple array-based LRU reference oracle for automated parity testing.
 */
export function referenceLruOracle(capacity, ops) {
  const order = []; // MRU at index 0
  const values = new Map();
  let hits = 0;
  let misses = 0;
  let evictions = 0;

  for (const item of ops) {
    const key = String(item.key);
    if (item.op === 'get') {
      if (!values.has(key)) {
        misses += 1;
      } else {
        hits += 1;
        const idx = order.indexOf(key);
        if (idx > 0) {
          order.splice(idx, 1);
          order.unshift(key);
        }
      }
    } else if (item.op === 'put') {
      if (capacity === 0) {
        misses += 1;
        continue;
      }
      if (values.has(key)) {
        hits += 1;
        values.set(key, item.value ?? key);
        const idx = order.indexOf(key);
        if (idx > 0) {
          order.splice(idx, 1);
          order.unshift(key);
        }
      } else {
        misses += 1;
        if (order.length >= capacity) {
          const evicted = order.pop();
          values.delete(evicted);
          evictions += 1;
        }
        values.set(key, item.value ?? key);
        order.unshift(key);
      }
    }
  }
  return { order, hits, misses, evictions };
}

export const LRU_PRESETS = Object.freeze([
  {
    id: 'strong-locality',
    label: 'Strong Temporal Locality',
    capacity: 3,
    sequence: 'PUT A 1, PUT B 2, GET A, PUT C 3, GET A, GET B, PUT D 4, GET A',
  },
  {
    id: 'sequential-scan',
    label: 'Sequential Scan (Thrashing)',
    capacity: 3,
    sequence: 'PUT K1, PUT K2, PUT K3, PUT K4, PUT K1, PUT K2, PUT K3, PUT K4',
  },
  {
    id: 'working-set-overflow',
    label: 'Working Set > Capacity',
    capacity: 2,
    sequence: 'PUT X, PUT Y, PUT Z, GET X, GET Y, PUT W, GET Z',
  },
  {
    id: 'hot-keys',
    label: 'Hot Keys (LRU vs FIFO)',
    capacity: 3,
    sequence: 'PUT A, PUT B, PUT C, GET A, PUT D, GET A, PUT E, GET A',
  },
]);
