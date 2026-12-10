/**
 * @file cacheSimulator.js
 * Bounded deterministic educational CPU cache simulator.
 *
 * Models Direct-Mapped, Set-Associative, and Fully Associative caches with
 * LRU or FIFO replacement and Write-Back / Write-Allocate educational policy.
 * Never claims to reproduce physical CPU hardware counters.
 */

import { formatHexAddress } from './memoryEvents.js';

export const CACHE_REPLACEMENT_POLICIES = Object.freeze({
  LRU: 'LRU',
  FIFO: 'FIFO',
});

export const CACHE_WRITE_POLICY = Object.freeze({
  id: 'write-back-write-allocate',
  label: 'Write-Back + Write-Allocate',
  description:
    'Reads and writes allocate a missed cache line into the set; writes mark the line dirty without generating immediate extra bus traffic in this simplified educational model.',
});

export function isPowerOfTwo(n) {
  const num = Number(n);
  return Number.isInteger(num) && num > 0 && (num & (num - 1)) === 0;
}

/**
 * Validate cache geometry and compute set/tag/offset bit breakdown.
 */
export function validateCacheConfig(config = {}) {
  const capacityBytes = Number(config.capacityBytes ?? 256);
  const lineSizeBytes = Number(config.lineSizeBytes ?? 16);
  const replacementPolicy = config.replacementPolicy ?? CACHE_REPLACEMENT_POLICIES.LRU;

  if (!isPowerOfTwo(capacityBytes) || capacityBytes < 16 || capacityBytes > 16384) {
    return {
      valid: false,
      error: 'Cache capacity must be a power of 2 between 16 and 16,384 bytes.',
    };
  }
  if (!isPowerOfTwo(lineSizeBytes) || lineSizeBytes < 4 || lineSizeBytes > capacityBytes) {
    return {
      valid: false,
      error: 'Cache line size must be a power of 2 between 4 bytes and cache capacity.',
    };
  }

  const numLines = capacityBytes / lineSizeBytes;
  const associativity =
    config.associativity === 'full' ? numLines : Number(config.associativity ?? 1);

  if (!isPowerOfTwo(associativity) || associativity < 1 || associativity > numLines) {
    return {
      valid: false,
      error: `Associativity (${associativity}) must be a power of 2 not exceeding total cache lines (${numLines}).`,
    };
  }

  if (!Object.values(CACHE_REPLACEMENT_POLICIES).includes(replacementPolicy)) {
    return {
      valid: false,
      error: `Unsupported replacement policy: ${replacementPolicy}. Use LRU or FIFO.`,
    };
  }

  const numSets = numLines / associativity;
  const offsetBits = Math.log2(lineSizeBytes);
  const indexBits = Math.log2(numSets);
  const tagBits = Math.max(1, 16 - offsetBits - indexBits);

  return {
    valid: true,
    error: null,
    normalized: {
      capacityBytes,
      lineSizeBytes,
      associativity,
      numLines,
      numSets,
      offsetBits,
      indexBits,
      tagBits,
      replacementPolicy,
      mappingLabel:
        associativity === 1
          ? 'Direct-Mapped (1-way)'
          : associativity === numLines
            ? `Fully Associative (${numLines}-way)`
            : `${associativity}-Way Set-Associative`,
    },
  };
}

export class CacheSimulator {
  constructor(config = {}, options = {}) {
    const validation = validateCacheConfig(config);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    this.config = validation.normalized;
    this.maxHistory = options.maxHistory ?? 120;
    this.reset();
  }

  reset() {
    this.sets = Array.from({ length: this.config.numSets }, (_, setIndex) => ({
      setIndex,
      ways: Array.from({ length: this.config.associativity }, (__, wayIndex) => ({
        wayIndex,
        valid: false,
        dirty: false,
        tag: null,
        lineAddress: null,
        insertedSeq: 0,
        lastUsedSeq: 0,
      })),
    }));
    this.accessSeq = 0;
    this.accesses = 0;
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
    this.history = [];
    this.lastAccess = null;
  }

  decomposeAddress(address) {
    const addr = Math.max(0, Math.trunc(Number(address) || 0));
    const { lineSizeBytes, numSets } = this.config;
    const offset = addr % lineSizeBytes;
    const blockNumber = Math.floor(addr / lineSizeBytes);
    const setIndex = numSets === 1 ? 0 : blockNumber % numSets;
    const tag = Math.floor(blockNumber / numSets);
    const lineAddress = blockNumber * lineSizeBytes;
    return { address: addr, offset, setIndex, tag, lineAddress };
  }

  access(address, accessType = 'read', stepIndex = 0) {
    const { offset, setIndex, tag, lineAddress } = this.decomposeAddress(address);
    const set = this.sets[setIndex];
    this.accessSeq += 1;
    this.accesses += 1;

    const existingWay = set.ways.find((w) => w.valid && w.tag === tag);
    let result;

    if (existingWay) {
      this.hits += 1;
      existingWay.lastUsedSeq = this.accessSeq;
      if (accessType === 'write') {
        existingWay.dirty = true;
      }
      result = {
        seq: this.accessSeq,
        stepIndex,
        address,
        hexAddress: formatHexAddress(address),
        lineAddress,
        hexLineAddress: formatHexAddress(lineAddress),
        accessType,
        setIndex,
        wayIndex: existingWay.wayIndex,
        tag,
        offset,
        hit: true,
        evicted: false,
        evictedTag: null,
        evictedLineAddress: null,
      };
    } else {
      this.misses += 1;
      let targetWay = set.ways.find((w) => !w.valid);
      let evicted = false;
      let evictedTag = null;
      let evictedLineAddress = null;

      if (!targetWay) {
        evicted = true;
        this.evictions += 1;
        targetWay = set.ways.reduce((victim, candidate) => {
          const vMetric =
            this.config.replacementPolicy === CACHE_REPLACEMENT_POLICIES.FIFO
              ? victim.insertedSeq
              : victim.lastUsedSeq;
          const cMetric =
            this.config.replacementPolicy === CACHE_REPLACEMENT_POLICIES.FIFO
              ? candidate.insertedSeq
              : candidate.lastUsedSeq;
          return cMetric < vMetric ? candidate : victim;
        }, set.ways[0]);
        evictedTag = targetWay.tag;
        evictedLineAddress = targetWay.lineAddress;
      }

      targetWay.valid = true;
      targetWay.dirty = accessType === 'write';
      targetWay.tag = tag;
      targetWay.lineAddress = lineAddress;
      targetWay.insertedSeq = this.accessSeq;
      targetWay.lastUsedSeq = this.accessSeq;

      result = {
        seq: this.accessSeq,
        stepIndex,
        address,
        hexAddress: formatHexAddress(address),
        lineAddress,
        hexLineAddress: formatHexAddress(lineAddress),
        accessType,
        setIndex,
        wayIndex: targetWay.wayIndex,
        tag,
        offset,
        hit: false,
        evicted,
        evictedTag,
        evictedLineAddress,
      };
    }

    if (this.history.length >= this.maxHistory) {
      this.history.shift();
    }
    this.history.push(result);
    this.lastAccess = result;
    return result;
  }

  getMetrics() {
    const hitRate = this.accesses > 0 ? (this.hits / this.accesses) * 100 : 0;
    const missRate = this.accesses > 0 ? (this.misses / this.accesses) * 100 : 0;
    return {
      accesses: this.accesses,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRate: Number(hitRate.toFixed(2)),
      missRate: Number(missRate.toFixed(2)),
    };
  }

  getSnapshot() {
    return {
      config: { ...this.config },
      writePolicy: CACHE_WRITE_POLICY,
      metrics: this.getMetrics(),
      lastAccess: this.lastAccess,
      sets: this.sets.map((s) => ({
        setIndex: s.setIndex,
        ways: s.ways.map((w) => ({
          ...w,
          hexLineAddress: w.valid ? formatHexAddress(w.lineAddress) : 'Empty',
        })),
      })),
      recentHistory: this.history.slice(-24).reverse(),
    };
  }
}
