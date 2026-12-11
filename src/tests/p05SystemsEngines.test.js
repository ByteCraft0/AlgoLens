import { describe, it, expect } from 'vitest';
import {
  TrieAutocompleteEngine,
  normalizeTrieWord,
  referenceAutocompleteOracle,
} from '../systems/trieAutocomplete.js';
import {
  buildGridGraph,
  buildRoadGraph,
  runShortestPath,
} from '../systems/routePlanner.js';
import {
  ConsistentHashRing,
  assignKeysModulo,
  compareRedistribution,
  generateBoundedKeys,
  hashRingPosition,
} from '../systems/consistentHashing.js';
import {
  FifoCacheEngine,
  LruCacheEngine,
  parseWorkloadSequence,
  referenceLruOracle,
  runCacheWorkloadComparison,
} from '../systems/lruCacheSim.js';

describe('P05 Real-World Systems Engines', () => {
  it('Trie Autocomplete: inserts, searches, deletes with pruning, and matches reference oracle', () => {
    const words = ['algo', 'algolens', 'algebra', 'algo', 'array', 'Bad!Word'];
    const engine = new TrieAutocompleteEngine();
    for (const w of words) engine.insert(w, 1);

    expect(normalizeTrieWord('  AlgO_1! ')).toBe('algo_1');
    expect(engine.searchWord('algo')).toBe(true);
    expect(engine.searchWord('alg')).toBe(false); // prefix only

    const res = engine.autocomplete('alg', 5);
    const oracle = referenceAutocompleteOracle(words, 'alg', 5);
    expect(res.suggestions).toEqual(oracle);

    // Empty prefix returns bounded top words
    const emptyRes = engine.autocomplete('', 3);
    expect(emptyRes.suggestions).toHaveLength(3);

    // Missing prefix returns empty
    expect(engine.autocomplete('zzz', 5).suggestions).toEqual([]);

    // Delete 'algebra' should prune unique suffix nodes ('e','b','r','a') while keeping 'alg'
    const del = engine.delete('algebra');
    expect(del.deleted).toBe(true);
    expect(del.prunedNodeIds).toHaveLength(4);
    expect(engine.searchWord('algebra')).toBe(false);
    expect(engine.searchWord('algo')).toBe(true);
  });

  it('Route Planner: verifies Dijkstra & A* optimality, zero-weight, unreachable, and negative-edge rejection', () => {
    const grid = buildGridGraph({
      rows: 5,
      cols: 6,
      obstacles: ['0,2', '1,2', '2,2', '3,2'],
      allowDiagonal: false,
    });
    const dRes = runShortestPath({ graph: grid, startId: '0,0', goalId: '0,4', algorithm: 'dijkstra' });
    const aRes = runShortestPath({ graph: grid, startId: '0,0', goalId: '0,4', algorithm: 'astar' });
    expect(dRes.reachable).toBe(true);
    expect(aRes.reachable).toBe(true);
    expect(aRes.cost).toBe(dRes.cost); // Optimal path cost parity
    expect(aRes.telemetry.nodesExpanded).toBeLessThanOrEqual(dRes.telemetry.nodesExpanded);

    // Start === Goal
    const sameRes = runShortestPath({ graph: grid, startId: '0,0', goalId: '0,0', algorithm: 'astar' });
    expect(sameRes.cost).toBe(0);
    expect(sameRes.path).toEqual(['0,0']);

    // Unreachable
    const blockedGrid = buildGridGraph({
      rows: 3,
      cols: 3,
      obstacles: ['0,1', '1,1', '2,1'],
    });
    const unreach = runShortestPath({ graph: blockedGrid, startId: '0,0', goalId: '0,2', algorithm: 'astar' });
    expect(unreach.reachable).toBe(false);
    expect(unreach.path).toEqual([]);

    // Zero-weight edges
    const zeroRoad = buildRoadGraph({
      nodes: [{ id: 'A' }, { id: 'B' }, { id: 'C' }],
      edges: [
        { from: 'A', to: 'B', weight: 0 },
        { from: 'B', to: 'C', weight: 3 },
        { from: 'A', to: 'C', weight: 5 },
      ],
    });
    const zRes = runShortestPath({ graph: zeroRoad, startId: 'A', goalId: 'C', algorithm: 'dijkstra' });
    expect(zRes.cost).toBe(3);
    expect(zRes.path).toEqual(['A', 'B', 'C']);

    // Negative edge rejection
    const negRoad = buildRoadGraph({
      nodes: [{ id: 'A' }, { id: 'B' }],
      edges: [{ from: 'A', to: 'B', weight: -2 }],
    });
    const negRes = runShortestPath({ graph: negRoad, startId: 'A', goalId: 'B', algorithm: 'dijkstra' });
    expect(negRes.valid).toBe(false);
    expect(negRes.error).toMatch(/negative/i);
  });

  it('Consistent Hashing: deterministic ring wraparound, zero-server behavior, and redistribution vs modulo', () => {
    expect(hashRingPosition('key-1')).toBe(hashRingPosition('key-1'));

    const emptyRing = new ConsistentHashRing(4);
    expect(emptyRing.assignKey('user:1')).toBeNull();

    const keys = generateBoundedKeys(60, 'k');
    const comp = compareRedistribution({
      keys,
      beforeServers: ['s1', 's2', 's3'],
      afterServers: ['s1', 's2', 's3', 's4'],
      virtualNodes: 16,
    });

    // Every key assigned to exactly one active server
    expect(comp.consistentHashing.after.assignments.every((a) => Boolean(a.serverId))).toBe(true);
    // Consistent hashing remaps far fewer keys than modulo hashing
    expect(comp.consistentHashing.movedCount).toBeLessThan(comp.moduloHashing.movedCount);

    const mod = assignKeysModulo(keys, []);
    expect(mod.every((m) => m.serverId === null)).toBe(true);
  });

  it('LRU Cache: matches reference oracle, handles capacity=0, and outperforms FIFO on hot keys', () => {
    const seq = parseWorkloadSequence('PUT A, PUT B, PUT C, GET A, PUT D, GET A, PUT E, GET A');
    const sim = runCacheWorkloadComparison(3, seq);
    const oracle = referenceLruOracle(3, seq);

    expect(sim.finalLru.listOrder.map((n) => n.key)).toEqual(oracle.order);
    expect(sim.finalLru.telemetry.hits).toBe(oracle.hits);
    expect(sim.finalLru.telemetry.misses).toBe(oracle.misses);
    expect(sim.finalLru.telemetry.evictions).toBe(oracle.evictions);

    // Hot-key workload: LRU keeps 'A', FIFO evicts 'A'
    expect(sim.finalLru.telemetry.hits).toBeGreaterThan(sim.finalFifo.hits);

    // Zero capacity
    const zeroLru = new LruCacheEngine(0);
    expect(zeroLru.getSnapshot().telemetry.hitRate).toBeNull(); // N/A when 0 accesses
    zeroLru.put('X', 1);
    expect(zeroLru.get('X').hit).toBe(false);

    // Dynamic capacity shrink
    const capLru = new LruCacheEngine(3);
    capLru.put('1', 1);
    capLru.put('2', 2);
    capLru.put('3', 3);
    const evicted = capLru.setCapacity(1);
    expect(evicted).toEqual(['1', '2']);
    expect(capLru.getSnapshot().occupancy).toBe(1);

    const fifo = new FifoCacheEngine(2);
    fifo.put('A', 1);
    fifo.put('B', 2);
    fifo.get('A');
    expect(fifo.put('C', 3).evictedKey).toBe('A');
  });
});
