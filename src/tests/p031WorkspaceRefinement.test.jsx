import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { MemoryExecutionView } from '../components/hardware/MemoryExecutionView.jsx';
import { HardwareTelemetryStrip } from '../components/hardware/HardwareTelemetryStrip.jsx';
import { simulateHardwareStateAtStep } from '../hardware/memoryFrameAdapter.js';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import { mergeSortAdapter } from '../algorithms/sorting/mergeSortAdapter.js';
import { getInspectorPrefs, saveInspectorPrefs } from '../services/storageService.js';

describe('P03.1 Workspace Layout & Hardware Refinement', () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1440 });
  });

  it('defaults inspector to collapsed for new preferences and respects explicit user preferences', () => {
    expect(getInspectorPrefs().collapsed).toBe(true);

    const { unmount } = render(
      <MemoryRouter>
        <WorkspaceShell
          title="Bubble Sort"
          categoryLabel="Sorting"
          canvasContent={<div data-testid="canvas">Canvas</div>}
          inspectorPanels={[
            { id: 'controls', label: 'Controls', content: <div data-testid="inspector-body">Controls Body</div> },
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.queryByTestId('inspector-body')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Expand inspector panel/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Expand inspector panel/i }));
    expect(screen.getByTestId('inspector-body')).toBeInTheDocument();
    expect(getInspectorPrefs().collapsed).toBe(false);
    unmount();

    // Explicit collapsed: false preference is respected on remount
    render(
      <MemoryRouter>
        <WorkspaceShell
          title="Bubble Sort"
          categoryLabel="Sorting"
          canvasContent={<div data-testid="canvas">Canvas</div>}
          inspectorPanels={[
            { id: 'controls', label: 'Controls', content: <div data-testid="inspector-body">Controls Body</div> },
          ]}
        />
      </MemoryRouter>
    );
    expect(screen.getByTestId('inspector-body')).toBeInTheDocument();
  });

  it('displays cache hit rate as N/A when no cache accesses have occurred', () => {
    render(
      <HardwareTelemetryStrip
        telemetry={{
          reads: 0,
          writes: 0,
          allocatedBytes: 28,
          peakAllocatedBytes: 28,
          allocationCount: 1,
          deallocationCount: 0,
          currentStackDepth: null,
          maxStackDepth: null,
          cacheHits: 0,
          cacheMisses: 0,
          cacheHitRate: 0,
        }}
      />
    );

    expect(screen.getByText('N/A')).toBeInTheDocument();
    expect(screen.queryByText('0%')).not.toBeInTheDocument();
  });

  it('highlights and follows the active execution line in SourceCodePanel', () => {
    const code = {
      javascript: Array.from({ length: 30 }, (_, i) => `const line${i + 1} = ${i + 1};`).join('\n'),
    };
    const { rerender } = render(
      <SourceCodePanel codeMap={code} activeLine={{ javascript: 2 }} deferEditor />
    );
    expect(screen.getByText('Active Line: 2')).toBeInTheDocument();
    expect(document.querySelector('[data-active-line="true"]').textContent).toContain('line2');

    rerender(<SourceCodePanel codeMap={code} activeLine={{ javascript: 18 }} deferEditor />);
    expect(screen.getByText('Active Line: 18')).toBeInTheDocument();
    expect(document.querySelector('[data-active-line="true"]').textContent).toContain('line18');
  });

  it('collapses the inspector completely via toolbar toggle, persists preference, and expands Learn/Memory modes', () => {
    saveInspectorPrefs({ width: 360, collapsed: false });

    render(
      <MemoryRouter>
        <WorkspaceShell
          title="Bubble Sort"
          categoryLabel="Sorting"
          canvasContent={<div data-testid="canvas">Canvas</div>}
          playbackControls={<div data-testid="playback-bar">Playback</div>}
          inspectorPanels={[
            { id: 'controls', label: 'Controls', content: <div data-testid="inspector-body">Controls Body</div> },
          ]}
          learnContent={<div data-testid="learn-body">Learn Body</div>}
          memoryContent={<div data-testid="memory-body">Memory Body</div>}
        />
      </MemoryRouter>
    );

    expect(screen.getByTestId('inspector-body')).toBeInTheDocument();

    const toggleBtn = screen.getByRole('button', { name: /Hide inspector panel/i });
    fireEvent.click(toggleBtn);

    expect(screen.queryByTestId('inspector-body')).not.toBeInTheDocument();
    expect(getInspectorPrefs().collapsed).toBe(true);
    expect(screen.getByRole('button', { name: /Expand inspector panel/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Expand inspector panel/i }));
    expect(screen.getByTestId('inspector-body')).toBeInTheDocument();
    expect(getInspectorPrefs().collapsed).toBe(false);

    // Learn mode uses full width (no max-w-4xl constraint)
    fireEvent.click(screen.getByRole('button', { name: /Learn/i }));
    const learnWrapper = screen.getByTestId('learn-body').parentElement;
    expect(learnWrapper.className).toContain('w-full');
    expect(learnWrapper.className).not.toContain('max-w-4xl');

    // Memory mode shares the synchronized playback controls
    fireEvent.click(screen.getByRole('button', { name: /Memory/i }));
    expect(screen.getByTestId('memory-body')).toBeInTheDocument();
    expect(screen.getByTestId('playback-bar')).toBeInTheDocument();
  });

  it('initializes Bubble Sort simulated memory at step 0 and tracks reads/writes/cache during playback', () => {
    const frames = bubbleSortAdapter.generateFrames([64, 34, 25, 12]);
    expect(frames.length).toBeGreaterThan(2);

    const step0 = simulateHardwareStateAtStep({
      algorithmId: 'bubble-sort',
      frames,
      stepIndex: 0,
    });
    expect(step0.supported).toBe(true);
    expect(step0.uninitialized).toBeFalsy();
    expect(step0.memory.blocks).toHaveLength(1);
    expect(step0.memory.blocks[0].cells.map((c) => c.value)).toEqual([64, 34, 25, 12]);
    expect(step0.telemetry.allocatedBytes).toBe(16);
    expect(step0.telemetry.reads).toBe(0);
    expect(step0.telemetry.writes).toBe(0);

    const lastStep = simulateHardwareStateAtStep({
      algorithmId: 'bubble-sort',
      frames,
      stepIndex: frames.length - 1,
    });
    expect(lastStep.telemetry.reads).toBeGreaterThan(0);
    expect(lastStep.telemetry.writes).toBeGreaterThan(0);
    expect(lastStep.telemetry.cacheHits + lastStep.telemetry.cacheMisses).toBeGreaterThan(0);

    // Deterministic backward scrub to step 0
    const backTo0 = simulateHardwareStateAtStep({
      algorithmId: 'bubble-sort',
      frames,
      stepIndex: 0,
    });
    expect(backTo0.telemetry).toEqual(step0.telemetry);
  });

  it('tracks Merge Sort call stack and auxiliary memory across frames', () => {
    const frames = mergeSortAdapter.generateFrames([8, 3, 5, 1]);
    const midStep = Math.floor(frames.length / 2);
    const state = simulateHardwareStateAtStep({
      algorithmId: 'merge-sort',
      frames,
      stepIndex: midStep,
    });
    expect(state.supported).toBe(true);
    expect(state.memory.blocks.length).toBeGreaterThanOrEqual(1);
    expect(state.callStack.maxDepth).toBeGreaterThan(1);
  });

  it('renders pre-execution empty state with initialization action when frames are empty on supported algorithms', () => {
    let initialized = false;
    render(
      <MemoryRouter>
        <MemoryExecutionView
          algorithmId="singly-linked-list-traversal"
          frames={[]}
          stepIndex={0}
          onInitializeExecution={() => {
            initialized = true;
          }}
          initializeLabel="Run Operation"
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Execution Not Initialized/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Run Operation/i }));
    expect(initialized).toBe(true);
  });

  it('renders balanced responsive telemetry grid with 8 cards', () => {
    const { container } = render(
      <HardwareTelemetryStrip
        telemetry={{
          reads: 4,
          writes: 2,
          allocatedBytes: 28,
          peakAllocatedBytes: 28,
          allocationCount: 1,
          deallocationCount: 0,
          currentStackDepth: null,
          maxStackDepth: null,
          cacheHits: 3,
          cacheMisses: 3,
          cacheHitRate: 50,
        }}
      />
    );

    const grid = container.querySelector('.grid');
    expect(grid.className).toContain('md:grid-cols-4');
    expect(grid.className).toContain('2xl:grid-cols-8');
    expect(grid.children).toHaveLength(8);
  });
});
