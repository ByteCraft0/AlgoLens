/**
 * @file callStackTracker.js
 * Deterministic educational call-stack tracker for recursive & function-oriented algorithms.
 */

import {
  createMemoryEvent,
  formatHexAddress,
  MEMORY_EVENT_TYPES,
  MEMORY_REGIONS,
} from './memoryEvents.js';

export class CallStackTracker {
  constructor(allocator = null, options = {}) {
    this.allocator = allocator;
    this.maxFrames = options.maxFrames ?? 512;
    this.reset();
  }

  reset() {
    this.frames = [];
    this.completedFrames = [];
    this.nextFrameId = 1;
    this.maxDepth = 0;
    this.totalCalls = 0;
    this.lastEvent = null; // { kind: 'push' | 'pop', frame }
  }

  clearStepHighlights() {
    this.lastEvent = null;
  }

  enterFrame({
    functionName,
    args = {},
    locals = {},
    state = 'executing',
    stepIndex = 0,
    frameBytes = 32,
  }) {
    const parentFrame = this.frames.length > 0 ? this.frames[this.frames.length - 1] : null;
    const frameId = `frame-${this.nextFrameId}`;
    this.nextFrameId += 1;
    const depth = this.frames.length + 1;
    if (depth > this.maxDepth) {
      this.maxDepth = depth;
    }
    this.totalCalls += 1;

    let stackAddress = 0x7000 + (depth - 1) * frameBytes;
    let blockId = null;
    if (this.allocator) {
      const block = this.allocator.allocateBlock({
        id: frameId,
        label: `${functionName}()`,
        region: MEMORY_REGIONS.STACK,
        sizeBytes: frameBytes,
        elementSize: 4,
        elementCount: Math.max(1, Math.floor(frameBytes / 4)),
        alignment: 8,
        owner: frameId,
        values: Object.values(args).slice(0, 4),
        stepIndex,
      });
      stackAddress = block.address;
      blockId = block.id;
    }

    const frame = {
      frameId,
      functionName,
      depth,
      parentFrameId: parentFrame ? parentFrame.frameId : null,
      parentFunctionName: parentFrame ? parentFrame.functionName : null,
      args: { ...args },
      locals: { ...locals },
      state,
      returnValue: undefined,
      address: stackAddress,
      hexAddress: formatHexAddress(stackAddress),
      blockId,
      enteredAtStep: stepIndex,
      exitedAtStep: null,
    };

    this.frames.push(frame);
    this.lastEvent = { kind: 'push', frame: { ...frame } };

    if (this.allocator) {
      this.allocator._recordEvent(
        createMemoryEvent({
          seq: this.allocator.seq + 1,
          stepIndex,
          type: MEMORY_EVENT_TYPES.ENTER_FUNCTION,
          region: MEMORY_REGIONS.STACK,
          address: stackAddress,
          blockId,
          label: functionName,
          sizeBytes: frameBytes,
          metadata: { depth, args },
        })
      );
    }

    return frame;
  }

  updateLocal(name, value, stepIndex = 0) {
    if (this.frames.length === 0) return null;
    const top = this.frames[this.frames.length - 1];
    top.locals[name] = value;
    if (this.allocator) {
      this.allocator._recordEvent(
        createMemoryEvent({
          seq: this.allocator.seq + 1,
          stepIndex,
          type: MEMORY_EVENT_TYPES.UPDATE_LOCAL,
          region: MEMORY_REGIONS.STACK,
          address: top.address,
          blockId: top.blockId,
          label: `${top.functionName}.${name}`,
          value,
        })
      );
    }
    return top;
  }

  updateTopState(state) {
    if (this.frames.length === 0) return null;
    const top = this.frames[this.frames.length - 1];
    top.state = state;
    return top;
  }

  exitFrame({ returnValue = undefined, stepIndex = 0 } = {}) {
    if (this.frames.length === 0) return null;
    const popped = this.frames.pop();
    popped.state = 'returned';
    popped.returnValue = returnValue;
    popped.exitedAtStep = stepIndex;

    if (this.completedFrames.length >= this.maxFrames) {
      this.completedFrames.shift();
    }
    this.completedFrames.push({ ...popped });
    this.lastEvent = { kind: 'pop', frame: { ...popped } };

    if (this.allocator) {
      if (popped.blockId) {
        this.allocator.releaseBlock(popped.blockId, stepIndex);
      }
      this.allocator._recordEvent(
        createMemoryEvent({
          seq: this.allocator.seq + 1,
          stepIndex,
          type: MEMORY_EVENT_TYPES.EXIT_FUNCTION,
          region: MEMORY_REGIONS.STACK,
          address: popped.address,
          blockId: popped.blockId,
          label: popped.functionName,
          value: returnValue,
          metadata: { depth: popped.depth },
        })
      );
    }

    return popped;
  }

  getSnapshot() {
    return {
      frames: this.frames.map((f) => ({
        ...f,
        args: { ...f.args },
        locals: { ...f.locals },
      })),
      currentDepth: this.frames.length,
      maxDepth: this.maxDepth,
      totalCalls: this.totalCalls,
      lastEvent: this.lastEvent,
      recentReturned: this.completedFrames.slice(-6).reverse(),
    };
  }
}
