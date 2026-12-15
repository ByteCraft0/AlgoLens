/**
 * @file memoryAllocator.js
 * Bounded deterministic educational memory allocator and virtual address space.
 *
 * Supports:
 * - Contiguous array addressing: baseAddress + index * elementSize
 * - Aligned non-overlapping block allocation (DATA, HEAP, STACK)
 * - Explicit block release and deterministic first-fit free-region reuse
 * - Bounds checking and controlled educational diagnostics (use-after-free, out-of-bounds, double-free)
 * - Snapshot & restore for deterministic forward/backward playback
 */

import {
  createMemoryEvent,
  DEFAULT_ADDRESS_SPACE,
  formatHexAddress,
  MEMORY_EVENT_TYPES,
  MEMORY_REGIONS,
} from './memoryEvents.js';

export function alignUp(value, alignment = 4) {
  const align = Math.max(1, Number(alignment) || 1);
  return Math.ceil(value / align) * align;
}

export function computeElementAddress(baseAddress, index, elementSize = 4) {
  return Number(baseAddress) + Number(index) * Number(elementSize);
}

export class SimulatedMemoryAllocator {
  constructor(options = {}) {
    this.dataBase = options.dataBase ?? DEFAULT_ADDRESS_SPACE.DATA_BASE;
    this.heapBase = options.heapBase ?? DEFAULT_ADDRESS_SPACE.HEAP_BASE;
    this.heapLimit = options.heapLimit ?? DEFAULT_ADDRESS_SPACE.HEAP_LIMIT;
    this.stackBase = options.stackBase ?? DEFAULT_ADDRESS_SPACE.STACK_BASE;
    this.stackLimit = options.stackLimit ?? DEFAULT_ADDRESS_SPACE.STACK_LIMIT;
    this.maxEvents = options.maxEvents ?? 4000;
    this.reset();
  }

  reset() {
    this.nextDataAddr = this.dataBase;
    this.nextHeapAddr = this.heapBase;
    this.nextStackAddr = this.stackBase;
    this.blocks = new Map();
    this.freeHeapRegions = [];
    this.allocationHistory = [];
    this.events = [];
    this.diagnostics = [];
    this.reads = 0;
    this.writes = 0;
    this.allocationCount = 0;
    this.deallocationCount = 0;
    this.allocatedBytes = 0;
    this.peakAllocatedBytes = 0;
    this.seq = 0;
    this.lastReadAddresses = new Set();
    this.lastWriteAddresses = new Set();
  }

  clearStepHighlights() {
    this.lastReadAddresses.clear();
    this.lastWriteAddresses.clear();
  }

  _recordEvent(event) {
    this.seq += 1;
    if (this.events.length >= this.maxEvents) {
      this.events.shift();
    }
    this.events.push(event);
  }

  _recordDiagnostic(kind, message, stepIndex, address = null) {
    this.diagnostics.push({
      seq: this.seq + 1,
      stepIndex,
      kind,
      message,
      address,
    });
  }

  /**
   * Allocate an aligned block in DATA, HEAP, or STACK without overlapping any active block.
   */
  allocateBlock({
    id,
    label = 'block',
    region = MEMORY_REGIONS.HEAP,
    sizeBytes,
    elementSize = 4,
    elementCount = null,
    alignment = 4,
    owner = 'runtime',
    values = [],
    stepIndex = 0,
  }) {
    const rawSize =
      sizeBytes !== undefined && sizeBytes !== null
        ? Number(sizeBytes)
        : Math.max(1, (elementCount ?? values.length) || 1) * Number(elementSize);
    const alignedSize = Math.max(alignUp(rawSize, alignment), alignment);
    const count =
      elementCount !== null && elementCount !== undefined
        ? Number(elementCount)
        : Math.max(1, Math.floor(rawSize / Math.max(1, Number(elementSize))));

    if (this.blocks.has(id) && !this.blocks.get(id).released) {
      const msg = `Duplicate active allocation id "${id}" prevented.`;
      this._recordDiagnostic('DUPLICATE_ALLOCATION', msg, stepIndex);
      throw new Error(msg);
    }

    let baseAddress = null;
    if (region === MEMORY_REGIONS.HEAP) {
      // Deterministic first-fit reuse of released free regions
      for (let i = 0; i < this.freeHeapRegions.length; i += 1) {
        const free = this.freeHeapRegions[i];
        const alignedStart = alignUp(free.address, alignment);
        const padding = alignedStart - free.address;
        if (free.sizeBytes - padding >= alignedSize) {
          baseAddress = alignedStart;
          const remaining = free.sizeBytes - padding - alignedSize;
          this.freeHeapRegions.splice(i, 1);
          if (padding > 0) {
            this.freeHeapRegions.push({ address: free.address, sizeBytes: padding });
          }
          if (remaining > 0) {
            this.freeHeapRegions.push({
              address: alignedStart + alignedSize,
              sizeBytes: remaining,
            });
          }
          this.freeHeapRegions.sort((a, b) => a.address - b.address);
          break;
        }
      }

      if (baseAddress === null) {
        const candidate = alignUp(this.nextHeapAddr, alignment);
        if (candidate + alignedSize > this.heapLimit) {
          const msg = `Simulated HEAP exhausted (${formatHexAddress(this.heapLimit)} limit).`;
          this._recordDiagnostic('OUT_OF_MEMORY', msg, stepIndex, candidate);
          throw new Error(msg);
        }
        baseAddress = candidate;
        this.nextHeapAddr = candidate + alignedSize;
      }
    } else if (region === MEMORY_REGIONS.STACK) {
      const candidate = alignUp(this.nextStackAddr, alignment);
      if (candidate + alignedSize > this.stackLimit) {
        const msg = `Simulated STACK overflow (${formatHexAddress(this.stackLimit)} limit).`;
        this._recordDiagnostic('STACK_OVERFLOW', msg, stepIndex, candidate);
        throw new Error(msg);
      }
      baseAddress = candidate;
      this.nextStackAddr = candidate + alignedSize;
    } else {
      const candidate = alignUp(this.nextDataAddr, alignment);
      baseAddress = candidate;
      this.nextDataAddr = candidate + alignedSize;
    }

    const cells = [];
    for (let i = 0; i < count; i += 1) {
      const addr = computeElementAddress(baseAddress, i, elementSize);
      cells.push({
        index: i,
        address: addr,
        hexAddress: formatHexAddress(addr),
        value: i < values.length ? values[i] : null,
        sizeBytes: elementSize,
      });
    }

    const block = {
      id,
      label,
      region,
      address: baseAddress,
      hexAddress: formatHexAddress(baseAddress),
      endAddress: baseAddress + alignedSize,
      sizeBytes: alignedSize,
      requestedBytes: rawSize,
      alignment,
      elementSize,
      elementCount: count,
      owner,
      released: false,
      allocatedAtStep: stepIndex,
      releasedAtStep: null,
      cells,
    };

    this.blocks.set(id, block);
    this.allocationCount += 1;
    this.allocatedBytes += alignedSize;
    if (this.allocatedBytes > this.peakAllocatedBytes) {
      this.peakAllocatedBytes = this.allocatedBytes;
    }
    this.allocationHistory.push({
      action: 'allocate',
      blockId: id,
      label,
      region,
      address: baseAddress,
      sizeBytes: alignedSize,
      stepIndex,
    });

    this._recordEvent(
      createMemoryEvent({
        seq: this.seq + 1,
        stepIndex,
        type: MEMORY_EVENT_TYPES.ALLOCATE_BLOCK,
        region,
        address: baseAddress,
        blockId: id,
        label,
        sizeBytes: alignedSize,
        metadata: { elementSize, elementCount: count, alignment, owner },
      })
    );

    return block;
  }

  /**
   * Explicitly release a previously allocated block and coalesce adjacent heap free regions.
   */
  releaseBlock(idOrAddress, stepIndex = 0) {
    const block = this._findBlock(idOrAddress);
    if (!block) {
      const msg = `Invalid release: no simulated block found for "${idOrAddress}".`;
      this._recordDiagnostic('INVALID_FREE', msg, stepIndex);
      return { ok: false, error: msg };
    }
    if (block.released) {
      const msg = `Double-free detected for block "${block.label}" at ${block.hexAddress}.`;
      this._recordDiagnostic('DOUBLE_FREE', msg, stepIndex, block.address);
      return { ok: false, error: msg };
    }

    block.released = true;
    block.releasedAtStep = stepIndex;
    this.deallocationCount += 1;
    this.allocatedBytes = Math.max(0, this.allocatedBytes - block.sizeBytes);

    if (block.region === MEMORY_REGIONS.HEAP) {
      this.freeHeapRegions.push({ address: block.address, sizeBytes: block.sizeBytes });
      this._coalesceFreeRegions();
    } else if (block.region === MEMORY_REGIONS.STACK && block.endAddress === this.nextStackAddr) {
      this.nextStackAddr = block.address;
    }

    this.allocationHistory.push({
      action: 'release',
      blockId: block.id,
      label: block.label,
      region: block.region,
      address: block.address,
      sizeBytes: block.sizeBytes,
      stepIndex,
    });

    this._recordEvent(
      createMemoryEvent({
        seq: this.seq + 1,
        stepIndex,
        type: MEMORY_EVENT_TYPES.RELEASE_BLOCK,
        region: block.region,
        address: block.address,
        blockId: block.id,
        label: block.label,
        sizeBytes: block.sizeBytes,
      })
    );

    return { ok: true, block };
  }

  _coalesceFreeRegions() {
    if (this.freeHeapRegions.length <= 1) return;
    this.freeHeapRegions.sort((a, b) => a.address - b.address);
    const merged = [this.freeHeapRegions[0]];
    for (let i = 1; i < this.freeHeapRegions.length; i += 1) {
      const prev = merged[merged.length - 1];
      const curr = this.freeHeapRegions[i];
      if (prev.address + prev.sizeBytes === curr.address) {
        prev.sizeBytes += curr.sizeBytes;
      } else {
        merged.push(curr);
      }
    }
    this.freeHeapRegions = merged;
  }

  _findBlock(idOrAddress) {
    if (typeof idOrAddress === 'string' && this.blocks.has(idOrAddress)) {
      return this.blocks.get(idOrAddress);
    }
    const addr = Number(idOrAddress);
    if (!Number.isFinite(addr)) return null;
    let releasedMatch = null;

    for (const block of this.blocks.values()) {
      if (addr >= block.address && addr < block.endAddress) {
        if (!block.released) return block;
        releasedMatch = block;
      }
    }

    return releasedMatch;
  }

  _locateCell(blockIdOrAddr, index = null) {
    const block = this._findBlock(blockIdOrAddr);
    if (!block) {
      return { errorKind: 'OUT_OF_BOUNDS', error: `Unmapped memory access (${blockIdOrAddr}).` };
    }
    if (block.released) {
      return {
        errorKind: 'USE_AFTER_FREE',
        error: `Use-after-free access on released block "${block.label}" (${block.hexAddress}).`,
        block,
      };
    }
    let cell = null;
    if (index !== null && index !== undefined) {
      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= block.cells.length
      ) {
        return {
          errorKind: 'OUT_OF_BOUNDS',
          error: `Index ${index} out of bounds for "${block.label}" [0..${block.cells.length - 1}].`,
          block,
        };
      }
      cell = block.cells[index];
    } else {
      const addr = Number(blockIdOrAddr);
      cell = block.cells.find((c) => addr >= c.address && addr < c.address + c.sizeBytes) || null;
      if (!cell) {
        return {
          errorKind: 'OUT_OF_BOUNDS',
          error: `Address ${formatHexAddress(addr)} outside valid elements of "${block.label}".`,
          block,
        };
      }
    }
    return { block, cell };
  }

  readMemory(blockIdOrAddr, index = null, stepIndex = 0) {
    const loc = this._locateCell(blockIdOrAddr, index);
    if (loc.error) {
      this._recordDiagnostic(loc.errorKind, loc.error, stepIndex, loc.block?.address ?? null);
      return { ok: false, error: loc.error, errorKind: loc.errorKind };
    }
    this.reads += 1;
    this.lastReadAddresses.add(loc.cell.address);
    this._recordEvent(
      createMemoryEvent({
        seq: this.seq + 1,
        stepIndex,
        type: MEMORY_EVENT_TYPES.READ_MEMORY,
        region: loc.block.region,
        address: loc.cell.address,
        blockId: loc.block.id,
        label: `${loc.block.label}[${loc.cell.index}]`,
        value: loc.cell.value,
        sizeBytes: loc.cell.sizeBytes,
      })
    );
    return { ok: true, value: loc.cell.value, address: loc.cell.address, cell: loc.cell };
  }

  writeMemory(blockIdOrAddr, index = null, value, stepIndex = 0) {
    const loc = this._locateCell(blockIdOrAddr, index);
    if (loc.error) {
      this._recordDiagnostic(loc.errorKind, loc.error, stepIndex, loc.block?.address ?? null);
      return { ok: false, error: loc.error, errorKind: loc.errorKind };
    }
    loc.cell.value = value;
    this.writes += 1;
    this.lastWriteAddresses.add(loc.cell.address);
    this._recordEvent(
      createMemoryEvent({
        seq: this.seq + 1,
        stepIndex,
        type: MEMORY_EVENT_TYPES.WRITE_MEMORY,
        region: loc.block.region,
        address: loc.cell.address,
        blockId: loc.block.id,
        label: `${loc.block.label}[${loc.cell.index}]`,
        value,
        sizeBytes: loc.cell.sizeBytes,
      })
    );
    return { ok: true, value, address: loc.cell.address, cell: loc.cell };
  }

  getAllBlocks() {
    return Array.from(this.blocks.values());
  }

  getActiveBlocks() {
    return this.getAllBlocks().filter((b) => !b.released);
  }

  getSnapshot() {
    return {
      blocks: this.getAllBlocks().map((b) => ({
        ...b,
        cells: b.cells.map((c) => ({
          ...c,
          isRead: this.lastReadAddresses.has(c.address),
          isWritten: this.lastWriteAddresses.has(c.address),
        })),
      })),
      freeHeapRegions: this.freeHeapRegions.map((r) => ({ ...r })),
      allocationHistory: this.allocationHistory.slice(-100),
      diagnostics: this.diagnostics.slice(-25),
      stats: {
        reads: this.reads,
        writes: this.writes,
        allocatedBytes: this.allocatedBytes,
        peakAllocatedBytes: this.peakAllocatedBytes,
        allocationCount: this.allocationCount,
        deallocationCount: this.deallocationCount,
      },
    };
  }
}
