/**
 * @file executionProfiler.js
 * Deterministic operation-count-based educational execution profiler & flame graph builder.
 *
 * Tracks nested function invocations, inclusive/exclusive operation costs,
 * maximum active recursion depth, and bounded flame graph blocks.
 * Explicitly distinct from wall-clock browser timing.
 */

export class ExecutionProfiler {
  constructor(options = {}) {
    this.maxNodes = options.maxNodes ?? 1500;
    this.reset();
  }

  reset() {
    this.root = {
      id: 'prof-root',
      name: 'program',
      depth: 0,
      startCost: 0,
      endCost: 0,
      inclusiveCost: 0,
      exclusiveCost: 0,
      childrenCost: 0,
      children: [],
      parentId: null,
      callCount: 1,
    };
    this.activeStack = [this.root];
    this.nodeCount = 1;
    this.totalCost = 0;
    this.maxDepth = 0;
    this.functionTotals = new Map();
  }

  enter(functionName, argsLabel = '') {
    const parent = this.activeStack[this.activeStack.length - 1] || this.root;
    const depth = this.activeStack.length;
    if (depth > this.maxDepth) {
      this.maxDepth = depth;
    }

    const displayName = argsLabel ? `${functionName}(${argsLabel})` : `${functionName}()`;
    let node;
    if (this.nodeCount < this.maxNodes) {
      this.nodeCount += 1;
      node = {
        id: `prof-${this.nodeCount}`,
        name: displayName,
        functionName,
        depth,
        startCost: this.totalCost,
        endCost: this.totalCost,
        inclusiveCost: 0,
        exclusiveCost: 0,
        childrenCost: 0,
        children: [],
        parentId: parent.id,
      };
      parent.children.push(node);
    } else {
      // Bounded fallback: aggregate into parent if node budget reached
      node = {
        id: parent.id,
        name: displayName,
        functionName,
        depth,
        startCost: this.totalCost,
        endCost: this.totalCost,
        inclusiveCost: 0,
        exclusiveCost: 0,
        childrenCost: 0,
        children: [],
        parentId: parent.id,
        overflowAggregated: true,
      };
    }

    this.activeStack.push(node);

    const agg = this.functionTotals.get(functionName) || {
      functionName,
      calls: 0,
      inclusiveCost: 0,
      exclusiveCost: 0,
    };
    agg.calls += 1;
    this.functionTotals.set(functionName, agg);
    return node;
  }

  recordCost(units = 1) {
    const cost = Math.max(0, Number(units) || 0);
    if (cost === 0) return;
    this.totalCost += cost;
    const top = this.activeStack[this.activeStack.length - 1] || this.root;
    top.exclusiveCost += cost;
    for (let i = 0; i < this.activeStack.length; i += 1) {
      this.activeStack[i].inclusiveCost += cost;
      this.activeStack[i].endCost = this.totalCost;
    }
    const fnKey = top.functionName || 'program';
    const agg = this.functionTotals.get(fnKey) || {
      functionName: fnKey,
      calls: 1,
      inclusiveCost: 0,
      exclusiveCost: 0,
    };
    agg.exclusiveCost += cost;
    this.functionTotals.set(fnKey, agg);
  }

  exit() {
    if (this.activeStack.length <= 1) return null;
    const node = this.activeStack.pop();
    node.endCost = this.totalCost;
    const parent = this.activeStack[this.activeStack.length - 1];
    if (parent) {
      parent.childrenCost += node.inclusiveCost;
    }
    const agg = this.functionTotals.get(node.functionName);
    if (agg) {
      agg.inclusiveCost += node.inclusiveCost;
    }
    return node;
  }

  finalizeOpenFrames() {
    while (this.activeStack.length > 1) {
      this.exit();
    }
  }

  getSnapshot() {
    const total = Math.max(1, this.totalCost);
    const flattenBlocks = [];
    const walk = (node) => {
      const widthPct = Number(((node.inclusiveCost / total) * 100).toFixed(2));
      const leftPct = Number(((node.startCost / total) * 100).toFixed(2));
      flattenBlocks.push({
        id: node.id,
        name: node.name,
        functionName: node.functionName || 'program',
        depth: node.depth,
        inclusiveCost: node.inclusiveCost,
        exclusiveCost: node.exclusiveCost,
        startCost: node.startCost,
        endCost: node.endCost,
        widthPct,
        leftPct,
      });
      for (let i = 0; i < node.children.length; i += 1) {
        walk(node.children[i]);
      }
    };
    walk(this.root);

    return {
      totalCost: this.totalCost,
      maxDepth: this.maxDepth,
      blocks: flattenBlocks,
      functionSummary: Array.from(this.functionTotals.values()).sort(
        (a, b) => b.inclusiveCost - a.inclusiveCost
      ),
      isOperationCountBased: true,
    };
  }
}
