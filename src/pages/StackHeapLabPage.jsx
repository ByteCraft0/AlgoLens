/**
 * @file StackHeapLabPage.jsx
 * Interactive Stack & Heap Laboratory (P03).
 * Demonstrates local variables, call-stack frame lifetimes, return values,
 * dynamic heap allocation, and explicit release vs stack unwinding.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Layers, Play, RotateCcw } from 'lucide-react';
import { SimulatedMemoryAllocator } from '../hardware/memoryAllocator.js';
import { CallStackTracker } from '../hardware/callStackTracker.js';
import { PointerTracker } from '../hardware/pointerTracker.js';
import { MEMORY_REGIONS } from '../hardware/memoryEvents.js';
import { CallStackVisualizer } from '../components/hardware/CallStackVisualizer.jsx';
import { PointerHeapView } from '../components/hardware/PointerHeapView.jsx';

const SCENARIO_STEPS = [
  { label: 'Step 0: Enter main()', desc: 'Allocate main() stack frame and initialize local head pointer to NULL.' },
  { label: 'Step 1: Call createNode(10)', desc: 'Push createNode(10) onto STACK and allocate Node(10) on HEAP.' },
  { label: 'Step 2: Return Node(10) to main()', desc: 'Pop createNode(10) stack frame; HEAP Node(10) persists via main.head.' },
  { label: 'Step 3: Call appendNode(head, 20)', desc: 'Push appendNode frame, allocate HEAP Node(20), link Node(10).next → Node(20).' },
  { label: 'Step 4: Return from appendNode()', desc: 'Pop appendNode frame; linked HEAP nodes remain alive across function return.' },
  { label: 'Step 5: Release Node(10) & Node(20)', desc: 'Explicitly free HEAP blocks and reset head → NULL before exiting main().' },
];

export default function StackHeapLabPage() {
  const [step, setStep] = useState(3);

  const state = useMemo(() => {
    const allocator = new SimulatedMemoryAllocator();
    const stack = new CallStackTracker(allocator);
    const pointers = new PointerTracker(allocator);

    // Step 0
    stack.enterFrame({ functionName: 'main', args: {}, locals: { head: '0x0000' }, stepIndex: 0 });
    pointers.assignPointer('head', null, 0);

    if (step >= 1) {
      stack.clearStepHighlights();
      pointers.clearStepHighlights();
      stack.enterFrame({ functionName: 'createNode', args: { val: 10 }, locals: {}, stepIndex: 1 });
      const n1 = pointers.ensureNode({ id: 'n1', label: 'Node', value: 10, fields: { next: null }, stepIndex: 1 });
      stack.updateLocal('ptr', n1.hexAddress, 1);
    }
    if (step >= 2) {
      stack.clearStepHighlights();
      pointers.clearStepHighlights();
      const n1 = pointers.nodes.get('n1');
      stack.exitFrame({ returnValue: n1?.hexAddress, stepIndex: 2 });
      stack.updateLocal('head', n1?.hexAddress, 2);
      pointers.assignPointer('head', 'n1', 2);
    }
    if (step >= 3) {
      stack.clearStepHighlights();
      pointers.clearStepHighlights();
      const n1 = pointers.nodes.get('n1');
      stack.enterFrame({
        functionName: 'appendNode',
        args: { head: n1?.hexAddress, val: 20 },
        locals: {},
        stepIndex: 3,
      });
      const n2 = pointers.ensureNode({ id: 'n2', label: 'Node', value: 20, fields: { next: null }, stepIndex: 3 });
      pointers.ensureNode({ id: 'n1', label: 'Node', value: 10, fields: { next: 'n2' }, stepIndex: 3 });
      stack.updateLocal('newNode', n2.hexAddress, 3);
    }
    if (step >= 4) {
      stack.clearStepHighlights();
      pointers.clearStepHighlights();
      stack.exitFrame({ returnValue: 'void', stepIndex: 4 });
    }
    if (step >= 5) {
      stack.clearStepHighlights();
      pointers.clearStepHighlights();
      pointers.releaseNode('n1', 5);
      pointers.releaseNode('n2', 5);
      pointers.assignPointer('head', null, 5);
      stack.updateLocal('head', '0x0000', 5);
      allocator.allocateBlock({
        id: 'cleanup-note',
        label: 'freed_marker',
        region: MEMORY_REGIONS.STACK,
        elementSize: 4,
        elementCount: 1,
        values: [0],
        stepIndex: 5,
      });
      allocator.releaseBlock('cleanup-note', 5);
    }

    return {
      stack: stack.getSnapshot(),
      pointers: pointers.getSnapshot(),
      memory: allocator.getSnapshot(),
    };
  }, [step]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#30363D] light:border-slate-200 pb-4">
        <div className="space-y-1">
          <Link
            to="/labs"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-400 light:text-cyan-700 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Laboratories</span>
          </Link>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400 light:text-indigo-700" />
            <h1 className="text-xl sm:text-2xl font-bold text-[#E6EDF3] light:text-slate-900">
              Stack &amp; Heap Laboratory
            </h1>
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600 max-w-2xl">
            Contrast automatic stack frame lifetimes against explicit heap allocations that outlive the function call that created them.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStep(0)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-xs font-medium text-[#E6EDF3] light:text-slate-900"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restart Trace</span>
        </button>
      </div>

      {/* Step Selector */}
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-mono font-bold text-cyan-400 light:text-cyan-700">
            {SCENARIO_STEPS[step].label}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={step <= 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="px-3 py-1 rounded-lg border border-[#30363D] light:border-slate-300 text-xs font-mono disabled:opacity-40"
            >
              Prev Step
            </button>
            <button
              type="button"
              disabled={step >= SCENARIO_STEPS.length - 1}
              onClick={() => setStep((s) => Math.min(SCENARIO_STEPS.length - 1, s + 1))}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold disabled:opacity-40"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Next Step</span>
            </button>
          </div>
        </div>
        <p className="text-xs text-[#8B949E] light:text-slate-600">{SCENARIO_STEPS[step].desc}</p>
        <div className="flex flex-wrap gap-1.5">
          {SCENARIO_STEPS.map((s, idx) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setStep(idx)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono border ${
                step === idx
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-bold'
                  : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
              }`}
            >
              {idx}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <CallStackVisualizer callStackSnapshot={state.stack} />
        <PointerHeapView
          pointerSnapshot={state.pointers}
          languageModelNote="Stack frames unwind automatically on return; Heap blocks persist until explicitly released in this C-like model."
        />
      </div>
    </div>
  );
}
