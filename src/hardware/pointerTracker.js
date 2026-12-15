/**
 * @file pointerTracker.js
 * Deterministic educational pointer and heap node reference tracker for AlgoLens P03.
 *
 * Explicitly models a C-like simulated pointer/node layout where each allocated
 * node keeps a stable hexadecimal address throughout an execution unless released.
 */

import {
  createMemoryEvent,
  DEFAULT_ADDRESS_SPACE,
  formatHexAddress,
  MEMORY_EVENT_TYPES,
  MEMORY_REGIONS,
} from './memoryEvents.js';

export class PointerTracker {
  constructor(allocator) {
    this.allocator = allocator;
    this.reset();
  }

  reset() {
    this.nodes = new Map(); // nodeId -> { id, label, value, address, hexAddress, fields: { next, prev, left, right }, released }
    this.namedPointers = new Map(); // name -> { name, targetNodeId, targetAddress, hexAddress }
    this.changedPointers = new Set();
    this.changedNodes = new Set();
  }

  clearStepHighlights() {
    this.changedPointers.clear();
    this.changedNodes.clear();
  }

  /**
   * Allocate or synchronize a heap node while preserving its simulated address across steps.
   */
  ensureNode({ id, label = 'Node', value = null, fields = {}, elementSize = 16, stepIndex = 0 }) {
    const existing = this.nodes.get(id);
    if (existing && !existing.released) {
      let updated = false;
      if (!Object.is(existing.value, value)) {
        existing.value = value;
        this.allocator.writeMemory(`node-${id}`, 0, value, stepIndex);
        updated = true;
      }
      for (const [fieldName, targetId] of Object.entries(fields)) {
        const prevTarget = existing.fields[fieldName] ?? null;
        if (prevTarget !== targetId) {
          existing.fields[fieldName] = targetId;
          this.changedNodes.add(id);
          this.changedPointers.add(`${id}.${fieldName}`);
          this.allocator._recordEvent(
            createMemoryEvent({
              seq: this.allocator.seq + 1,
              stepIndex,
              type: MEMORY_EVENT_TYPES.UPDATE_REFERENCE,
              region: MEMORY_REGIONS.HEAP,
              address: existing.address,
              blockId: `node-${id}`,
              label: `${label}.${fieldName}`,
              value: targetId !== null && targetId !== undefined
                ? this.nodes.get(targetId)?.hexAddress || targetId
                : 'NULL',
            })
          );
          updated = true;
        }
      }
      if (updated) {
        this.changedNodes.add(id);
      }
      return existing;
    }

    const block = this.allocator.allocateBlock({
      id: `node-${id}`,
      label: `${label}(${value ?? id})`,
      region: MEMORY_REGIONS.HEAP,
      sizeBytes: elementSize,
      elementSize,
      elementCount: 1,
      alignment: 8,
      owner: 'heap-node',
      values: [value],
      stepIndex,
    });

    const node = {
      id,
      label,
      value,
      address: block.address,
      hexAddress: block.hexAddress,
      fields: { ...fields },
      released: false,
    };
    this.nodes.set(id, node);
    this.changedNodes.add(id);
    return node;
  }

  releaseNode(id, stepIndex = 0) {
    const node = this.nodes.get(id);
    if (!node || node.released) return;
    node.released = true;
    this.changedNodes.add(id);
    this.allocator.releaseBlock(`node-${id}`, stepIndex);

    for (const [name, pointer] of this.namedPointers) {
      if (pointer.targetNodeId === id) {
        this.namedPointers.set(name, {
          ...pointer,
          targetAddress: null,
          hexAddress: 'DANGLING',
        });

        this.changedPointers.add(name);
      }
    }
  }

  assignPointer(name, targetNodeId = null, stepIndex = 0) {
    const target = targetNodeId !== null && targetNodeId !== undefined
      ? this.nodes.get(targetNodeId)
      : null;
    const targetAddress = target && !target.released ? target.address : DEFAULT_ADDRESS_SPACE.NULL_ADDRESS;
    const prev = this.namedPointers.get(name);
    const changed =
      !prev ||
      prev.targetNodeId !== (target && !target.released ? targetNodeId : null) ||
      prev.targetAddress !== targetAddress;
    const entry = {
      name,
      targetNodeId: target && !target.released ? targetNodeId : null,
      targetAddress,
      hexAddress: formatHexAddress(targetAddress),
    };
    this.namedPointers.set(name, entry);
    if (changed) {
      this.changedPointers.add(name);
      this.allocator._recordEvent(
        createMemoryEvent({
          seq: this.allocator.seq + 1,
          stepIndex,
          type: MEMORY_EVENT_TYPES.ASSIGN_POINTER,
          region: MEMORY_REGIONS.STACK,
          address: targetAddress,
          label: name,
          value: entry.hexAddress,
          metadata: { targetNodeId: entry.targetNodeId },
        })
      );
    }
    return entry;
  }

  getSnapshot() {
    const resolveField = (targetId) => {
      if (targetId === null || targetId === undefined) {
        return { targetId: null, address: DEFAULT_ADDRESS_SPACE.NULL_ADDRESS, hexAddress: 'NULL (0x0000)' };
      }
      const target = this.nodes.get(targetId);
      if (!target || target.released) {
        return { targetId, address: null, hexAddress: 'DANGLING' };
      }
      return { targetId, address: target.address, hexAddress: target.hexAddress };
    };

    return {
      nodes: Array.from(this.nodes.values()).map((n) => ({
        id: n.id,
        label: n.label,
        value: n.value,
        address: n.address,
        hexAddress: n.hexAddress,
        released: n.released,
        isChanged: this.changedNodes.has(n.id),
        fields: Object.fromEntries(
          Object.entries(n.fields).map(([k, v]) => [
            k,
            {
              ...resolveField(v),
              isChanged: this.changedPointers.has(`${n.id}.${k}`),
            },
          ])
        ),
      })),
      namedPointers: Array.from(this.namedPointers.values()).map((p) => ({
        ...p,
        isChanged: this.changedPointers.has(p.name),
      })),
    };
  }
}
