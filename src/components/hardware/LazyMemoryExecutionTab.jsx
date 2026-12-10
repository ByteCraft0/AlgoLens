/**
 * @file LazyMemoryExecutionTab.jsx
 * Lazy-loaded wrapper for MemoryExecutionView so hardware simulation code
 * is only fetched and evaluated when the user opens the Memory tab.
 */

import { Suspense, lazy } from 'react';

const MemoryExecutionView = lazy(() =>
  import('./MemoryExecutionView.jsx').then((m) => ({ default: m.MemoryExecutionView }))
);

export function LazyMemoryExecutionTab({
  algorithmId,
  frames = [],
  stepIndex = 0,
  wallClockMs = null,
  onInitializeExecution = null,
  initializeLabel = 'Initialize Execution',
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 text-xs font-mono text-[#8B949E] light:text-slate-600">
          Initializing simulated memory &amp; hardware inspector...
        </div>
      }
    >
      <MemoryExecutionView
        algorithmId={algorithmId}
        frames={frames}
        stepIndex={stepIndex}
        wallClockMs={wallClockMs}
        onInitializeExecution={onInitializeExecution}
        initializeLabel={initializeLabel}
      />
    </Suspense>
  );
}
