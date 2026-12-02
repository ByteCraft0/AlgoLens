import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { ArrayVisualizer } from '../visualizers/ArrayVisualizer.jsx';
import { TreeHeapVisualizer } from '../visualizers/TreeHeapVisualizer.jsx';
import { AuxiliaryArraysPanel } from '../visualizers/AuxiliaryArraysPanel.jsx';
import { BucketVisualizer } from '../visualizers/BucketVisualizer.jsx';
import { SortingNetworkVisualizer } from '../visualizers/SortingNetworkVisualizer.jsx';
import { ExecutionStatsPanel } from '../components/workspace/ExecutionStatsPanel.jsx';
import { InputConfigPanel } from '../components/workspace/InputConfigPanel.jsx';
import { PlannedSortingPage } from '../pages/PlannedSortingPage.jsx';

function renderWithSettings(ui) {
  return render(<SettingsProvider>{ui}</SettingsProvider>);
}

/**
 * NOTE: Component tests below use clearly labeled SYNTHETIC FIXTURE payloads strictly to validate
 * reusable Phase 01.F visualization primitives. They are NOT derived from implemented C adapters.
 */
describe('Phase 01.F Framework Visualization Primitives (Synthetic Test Fixtures)', () => {
  it('supports Bars/Cells toggle, gap groups, prefix reversal range, and pointers in ArrayVisualizer', async () => {
    const user = userEvent.setup();
    const syntheticOverlay = {
      gap: 3,
      gapGroups: [{ groupId: 0, indices: [0, 3] }],
      reversalRange: { start: 0, end: 2, label: 'flip(0..2)' },
      pointers: [{ name: 'k', index: 2 }],
      regions: [{ label: 'Sorted Suffix', start: 3, end: 4 }],
    };

    renderWithSettings(
      <ArrayVisualizer
        state={[8, 3, 5, 2, 9]}
        activeIds={[0, 3]}
        finalizedIds={[4]}
        metadata={{ array: syntheticOverlay, elementTags: ['', '', '', '', ''] }}
      />
    );

    expect(screen.getByTestId('array-gap-badge')).toHaveTextContent('Gap h = 3');
    expect(screen.getByTestId('array-reversal-badge')).toHaveTextContent('flip(0..2)');
    expect(screen.getByTestId('prefix-reversal-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('overlay-pointer-2')).toHaveTextContent('k');

    // Toggle to Cell View
    await user.click(screen.getByRole('button', { name: 'Cells' }));
    expect(screen.getByTestId('array-cell-view')).toBeInTheDocument();
    expect(screen.getByTestId('array-cell-0')).toBeInTheDocument();
    expect(screen.getByTestId('array-cell-4')).toHaveTextContent('9');
  });

  it('renders TreeHeapVisualizer from synthetic heap fixture and fires synchronized array index clicks', async () => {
    const user = userEvent.setup();
    const onSelectIndex = vi.fn();
    const syntheticHeapFixture = {
      mode: 'heap',
      variant: 'max',
      rootId: 'n0',
      heapSize: 3,
      activeStepLabel: 'siftDown(0)',
      nodes: [
        { id: 'n0', value: 40, arrayIndex: 0, leftId: 'n1', rightId: 'n2', status: 'comparing' },
        { id: 'n1', value: 25, arrayIndex: 1, leftId: 'n3', rightId: null, status: 'active' },
        { id: 'n2', value: 30, arrayIndex: 2, leftId: null, rightId: null, status: 'idle' },
        { id: 'n3', value: 99, arrayIndex: 3, leftId: null, rightId: null, status: 'finalized' },
      ],
      edges: [{ fromId: 'n0', toId: 'n1', comparing: true }],
    };

    render(
      <TreeHeapVisualizer treeHeap={syntheticHeapFixture} onSelectArrayIndex={onSelectIndex} />
    );

    expect(screen.getByText('Max-Heap Tree View')).toBeInTheDocument();
    expect(screen.getByTestId('tree-heap-size-badge')).toHaveTextContent('Heap Size: 3');
    expect(screen.getByTestId('tree-node-n0')).toBeInTheDocument();

    await user.click(screen.getByTestId('tree-node-n1'));
    expect(onSelectIndex).toHaveBeenCalledWith(1);
  });

  it('renders generic auxiliary buffers in AuxiliaryArraysPanel for synthetic non-comparison fixtures', () => {
    const syntheticCountingBuffers = {
      title: 'Counting Sort Buffers (Synthetic Fixture)',
      phaseLabel: 'Prefix Sum Pass',
      buffers: [
        {
          id: 'count',
          label: 'count[] Frequency',
          role: 'frequency',
          pointers: { c: 2 },
          readIndices: [1],
          writeIndices: [2],
          items: [
            { index: 0, value: 1, status: 'idle' },
            { index: 1, value: 2, status: 'read' },
            { index: 2, value: 3, status: 'write' },
          ],
        },
      ],
    };

    render(<AuxiliaryArraysPanel auxiliary={syntheticCountingBuffers} />);
    expect(screen.getByTestId('aux-generic-buffers-panel')).toBeInTheDocument();
    expect(screen.getByTestId('aux-buffer-count')).toHaveTextContent('count[] Frequency');
    expect(screen.getByTestId('aux-buffer-count-slot-2')).toBeInTheDocument();
  });

  it('renders BucketVisualizer from synthetic bucket distribution fixture with identity tags', () => {
    const syntheticBuckets = {
      phase: 'collect',
      phaseLabel: 'Collecting Sorted Buckets',
      activeBucketId: 'b1',
      activePass: 1,
      buckets: [
        {
          id: 'b0',
          label: 'Bucket 0 [0..9]',
          items: [{ id: 'x0', value: 4, tag: 'A', status: 'idle' }],
        },
        {
          id: 'b1',
          label: 'Bucket 1 [10..19]',
          items: [
            { id: 'x1', value: 12, tag: '', status: 'active' },
            { id: 'x2', value: 15, tag: '', status: 'idle' },
          ],
        },
      ],
    };

    render(<BucketVisualizer bucketState={syntheticBuckets} />);
    expect(screen.getByTestId('bucket-visualizer')).toBeInTheDocument();
    expect(screen.getByTestId('bucket-slot-b1')).toHaveTextContent('2 items');
    expect(screen.getByText('Sequential Bucket Collection')).toBeInTheDocument();
  });

  it('renders SortingNetworkVisualizer from synthetic parallel comparator fixture', () => {
    const syntheticNetwork = {
      wireCount: 4,
      executionMode: 'grouped',
      activeStageIndex: 1,
      stages: [
        {
          stageIndex: 0,
          label: 'Stage 1',
          pairs: [
            { i: 0, j: 1, status: 'done' },
            { i: 2, j: 3, status: 'done' },
          ],
        },
        {
          stageIndex: 1,
          label: 'Stage 2',
          pairs: [{ i: 1, j: 2, status: 'swapped' }],
        },
      ],
    };

    render(<SortingNetworkVisualizer sortingNetwork={syntheticNetwork} />);
    expect(screen.getByTestId('sorting-network-visualizer')).toBeInTheDocument();
    expect(screen.getByText(/Parallel Stage/i)).toBeInTheDocument();
    expect(screen.getByTestId('network-stage-0')).toBeInTheDocument();
    expect(screen.getByTestId('network-stage-1')).toBeInTheDocument();
  });

  it('renders capability-aware extended stats and optional InputConfigPanel parameters only when enabled', async () => {
    const user = userEvent.setup();
    render(
      <ExecutionStatsPanel
        stats={{
          comparisons: 10,
          swaps: 4,
          reads: 20,
          writes: 8,
          custom: {
            heapifyOps: 5,
            extractOps: 3,
            networkStages: 2,
          },
        }}
        complexity={{ time: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)' }, space: { auxiliary: 'O(1)' } }}
        currentStep={0}
        totalSteps={10}
      />
    );

    expect(screen.getByTestId('custom-stat-heapifyOps')).toHaveTextContent('5');
    expect(screen.getByTestId('custom-stat-extractOps')).toHaveTextContent('3');
    expect(screen.getByTestId('custom-stat-networkStages')).toHaveTextContent('2');
    expect(screen.queryByTestId('custom-stat-digitPasses')).not.toBeInTheDocument();

    const onApply = vi.fn().mockReturnValue({ success: true });
    render(
      <InputConfigPanel
        currentInput={[5, 10, 15]}
        onApplyInput={onApply}
        inputConstraints={{
          uiMinSize: 2,
          maxSize: 50,
          allowNegative: false,
          supportsRadixBase: true,
          radixBases: [10, 16],
          restrictionNote: 'Non-negative integers only.',
        }}
      />
    );

    expect(screen.getByTestId('input-optional-controls')).toBeInTheDocument();
    expect(screen.getByText('Non-negative integers only.')).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/42, 17, 89/i);
    await user.clear(input);
    await user.type(input, '5, -3, 12');
    await user.click(screen.getByRole('button', { name: /apply input/i }));
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByText(/negative values are not supported/i)).toBeInTheDocument();
  });

  it('renders PlannedSortingPage cleanly for planned algorithms with disabled execution controls', () => {
    render(
      <MemoryRouter initialEntries={['/workspace/sorting/shell-sort']}>
        <Routes>
          <Route path="/workspace/sorting/:algorithmId" element={<PlannedSortingPage />} />
        </Routes>
      </MemoryRouter>
    );

    const page = screen.getByTestId('planned-sorting-page');
    expect(within(page).getByRole('heading', { name: 'Shell Sort' })).toBeInTheDocument();
    expect(within(page).getByTestId('planned-status-badge')).toHaveTextContent('Planned');
    expect(within(page).getByRole('button', { name: /start playback \(disabled\)/i })).toBeDisabled();
    expect(within(page).getByText('Array Visualizer (Gap Group Highlighting)')).toBeInTheDocument();
    expect(within(page).getByText('comparison-based')).toBeInTheDocument();
  });
});
