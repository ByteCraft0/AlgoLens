import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { RecursionTreeVisualizer } from '../visualizers/RecursionTreeVisualizer.jsx';
import { CallStackPanel } from '../visualizers/CallStackPanel.jsx';
import { AuxiliaryArraysPanel } from '../visualizers/AuxiliaryArraysPanel.jsx';
import { ArrayVisualizer } from '../visualizers/ArrayVisualizer.jsx';
import { AlgorithmWorkspace } from '../components/workspace/AlgorithmWorkspace.jsx';
import { PartitionInfoPanel } from '../visualizers/PartitionInfoPanel.jsx';
import { QuickSortComparisonPanel } from '../components/workspace/QuickSortComparisonPanel.jsx';
import { mergeSortAdapter } from '../algorithms/sorting/mergeSortAdapter.js';
import { quickSortLomutoAdapter } from '../algorithms/sorting/quickSortLomutoAdapter.js';
import { quickSortHoareAdapter } from '../algorithms/sorting/quickSortHoareAdapter.js';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import { validateFrames } from '../engine/frameValidator.js';
import { OperationType } from '../engine/types.js';

function renderWithProviders(ui) {
  localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </SettingsProvider>
    </ThemeProvider>
  );
}

describe('Recursive Visualizers & Merge Sort Workspace UI', () => {
  it('renders RecursionTreeVisualizer with pending, active, base-case, merging, and completed nodes', () => {
    const frames = validateFrames(mergeSortAdapter.generateFrames([38, 27, 43, 3]));
    const mergeFrame = frames.find((f) => f.operationType === OperationType.COMPARE);

    const { container } = renderWithProviders(
      <RecursionTreeVisualizer
        tree={mergeFrame.metadata.recursion.tree}
        activeCallId={mergeFrame.metadata.recursion.activeCallId}
        activeBoundaries={mergeFrame.metadata.recursion.activeBoundaries}
      />
    );

    expect(screen.getByTestId('recursion-tree-panel')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(screen.getByTestId('tree-node-ms-0')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Active Call')).toBeInTheDocument();
    expect(screen.getByText('Base Case')).toBeInTheDocument();
    expect(screen.getByText('Merging')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  it('renders CallStackPanel in LIFO order and displays empty state when idle', () => {
    const { rerender } = renderWithProviders(
      <CallStackPanel callStack={[]} activeCallId={null} maxDepthReached={0} maxActiveFrames={0} />
    );
    expect(screen.getByTestId('call-stack-empty')).toBeInTheDocument();

    const frames = validateFrames(mergeSortAdapter.generateFrames([38, 27, 43, 3]));
    const compareFrame = frames.find((f) => f.operationType === OperationType.COMPARE);
    const rec = compareFrame.metadata.recursion;

    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <CallStackPanel
              callStack={rec.callStack}
              activeCallId={rec.activeCallId}
              maxDepthReached={rec.maxDepthReached}
              maxActiveFrames={rec.maxActiveFrames}
            />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.queryByTestId('call-stack-empty')).not.toBeInTheDocument();
    expect(screen.getByText('merge')).toBeInTheDocument();
    expect(screen.getAllByText('mergeSort').length).toBeGreaterThan(0);
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();
  });

  it('shows AuxiliaryArraysPanel buffers when allocated and removes them when released', () => {
    const frames = validateFrames(mergeSortAdapter.generateFrames([38, 27]));
    const allocFrame = frames.find((f) => f.operationType === OperationType.ALLOCATE);
    const freeFrame = frames.find((f) => f.operationType === OperationType.FREE);
    const afterReturnFrame = frames[frames.indexOf(freeFrame) + 1];

    const { rerender } = renderWithProviders(
      <AuxiliaryArraysPanel auxiliary={allocFrame.metadata.recursion.auxiliary} />
    );
    expect(screen.getByTestId('aux-array-L')).toBeInTheDocument();
    expect(screen.getByTestId('aux-array-R')).toBeInTheDocument();

    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <AuxiliaryArraysPanel auxiliary={freeFrame.metadata.recursion.auxiliary} />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByTestId('aux-freed-badge')).toBeInTheDocument();

    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <AuxiliaryArraysPanel auxiliary={afterReturnFrame.metadata.recursion.auxiliary} />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByTestId('aux-arrays-idle')).toBeInTheDocument();
    expect(screen.queryByTestId('aux-array-L')).not.toBeInTheDocument();
  });

  it('renders ArrayVisualizer Merge Sort subarray brackets, mid divider, k pointer, and respects reduced motion', () => {
    localStorage.setItem(
      'algolens_settings_v1',
      JSON.stringify({ reducedMotion: true, showLabels: true, showIndices: true })
    );
    const frames = validateFrames(mergeSortAdapter.generateFrames([38, 27, 43, 3]));
    const writeFrame = frames.find((f) => f.operationType === OperationType.WRITE);

    renderWithProviders(
      <ArrayVisualizer
        state={writeFrame.state}
        activeIds={writeFrame.activeIds}
        comparisonIds={writeFrame.comparisonIds}
        modifiedIds={writeFrame.modifiedIds}
        finalizedIds={writeFrame.finalizedIds}
        operationType={writeFrame.operationType}
        metadata={writeFrame.metadata}
      />
    );

    expect(document.documentElement.classList.contains('reduced-motion')).toBe(true);
    expect(screen.getByTestId('merge-subarray-bar')).toBeInTheDocument();
    expect(screen.getByTestId('merge-subarray-bracket')).toBeInTheDocument();
    expect(screen.getByText('Write-Back')).toBeInTheDocument();

    localStorage.removeItem('algolens_settings_v1');
    document.documentElement.classList.remove('reduced-motion');
  });

  it('supports stepping forward, backward, restarting, and switching inside AlgorithmWorkspace for Merge Sort', async () => {
    const { rerender } = renderWithProviders(<AlgorithmWorkspace adapter={mergeSortAdapter} />);

    expect(screen.getByRole('heading', { name: 'Merge Sort' })).toBeInTheDocument();
    expect(screen.getByTestId('aux-arrays-idle')).toBeInTheDocument();

    const nextBtn = screen.getByRole('button', { name: /next step/i });
    const prevBtn = screen.getByRole('button', { name: /previous step/i });
    const restartBtn = screen.getByRole('button', { name: /restart/i });

    // Step forward into mergeSort(0, 6)
    fireEvent.click(nextBtn);
    expect(screen.getAllByTestId('stack-frame-ms-0').length).toBeGreaterThan(0);

    // Step backward back to step 0
    fireEvent.click(prevBtn);
    expect(screen.getAllByTestId('call-stack-empty').length).toBeGreaterThan(0);

    // Step forward twice and restart
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    expect(screen.getAllByTestId('stack-frame-ms-0').length).toBeGreaterThan(0);
    fireEvent.click(restartBtn);
    expect(screen.getAllByTestId('call-stack-empty').length).toBeGreaterThan(0);

    // Switch adapter to Bubble Sort and verify recursive panels unmount cleanly
    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <AlgorithmWorkspace adapter={bubbleSortAdapter} />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByRole('heading', { name: 'Bubble Sort' })).toBeInTheDocument();
    expect(screen.queryByTestId('recursion-tree-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('call-stack-panel')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('renders Quick Sort PartitionInfoPanel, self-swap indicator, safe i=low-1 marker, and workspace switching without Merge Sort L/R buffers', async () => {
    localStorage.setItem(
      'algolens_settings_v1',
      JSON.stringify({ reducedMotion: true, showLabels: true, showIndices: true })
    );

    const frames = validateFrames(quickSortLomutoAdapter.generateFrames([3, 9]));
    const initPtrFrame = frames.find((f) => f.metadata.partition.stage === 'init-pointers');
    const selfSwapFrame = frames.find(
      (f) => f.operationType === OperationType.SWAP && f.metadata.partition.activeSwap?.isSelfSwap
    );

    const { rerender } = renderWithProviders(
      <div>
        <ArrayVisualizer
          state={initPtrFrame.state}
          activeIds={initPtrFrame.activeIds}
          comparisonIds={initPtrFrame.comparisonIds}
          modifiedIds={initPtrFrame.modifiedIds}
          finalizedIds={initPtrFrame.finalizedIds}
          operationType={initPtrFrame.operationType}
          metadata={initPtrFrame.metadata}
        />
        <PartitionInfoPanel partition={initPtrFrame.metadata.partition} />
      </div>
    );

    expect(document.documentElement.classList.contains('reduced-motion')).toBe(true);
    expect(screen.getByTestId('partition-subarray-bar')).toBeInTheDocument();
    expect(screen.getByTestId('partition-i-boundary')).toBeInTheDocument();
    expect(screen.getByTestId('partition-i-badge')).toHaveTextContent('i=-1 (empty)');
    expect(screen.getByTestId('partition-info-panel')).toBeInTheDocument();

    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <div>
              <ArrayVisualizer
                state={selfSwapFrame.state}
                activeIds={selfSwapFrame.activeIds}
                comparisonIds={selfSwapFrame.comparisonIds}
                modifiedIds={selfSwapFrame.modifiedIds}
                finalizedIds={selfSwapFrame.finalizedIds}
                operationType={selfSwapFrame.operationType}
                metadata={selfSwapFrame.metadata}
              />
              <PartitionInfoPanel partition={selfSwapFrame.metadata.partition} />
            </div>
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByTestId('self-swap-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('partition-swap-detail')).toHaveTextContent(/Self-Swap/i);

    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <AlgorithmWorkspace adapter={quickSortLomutoAdapter} />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: 'Quick Sort (Lomuto Partition)' })).toBeInTheDocument();
    expect(screen.queryByTestId('aux-arrays-idle')).not.toBeInTheDocument();
    expect(screen.queryByTestId('aux-arrays-panel')).not.toBeInTheDocument();

    const nextBtn = screen.getByRole('button', { name: /next step/i });
    const prevBtn = screen.getByRole('button', { name: /previous step/i });
    const restartBtn = screen.getByRole('button', { name: /restart/i });

    fireEvent.click(nextBtn);
    expect(screen.getAllByTestId('stack-frame-qs-0').length).toBeGreaterThan(0);

    fireEvent.click(prevBtn);
    expect(screen.getAllByTestId('call-stack-empty').length).toBeGreaterThan(0);

    fireEvent.click(nextBtn);
    fireEvent.click(restartBtn);
    expect(screen.getAllByTestId('call-stack-empty').length).toBeGreaterThan(0);

    localStorage.removeItem('algolens_settings_v1');
    document.documentElement.classList.remove('reduced-motion');

    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('renders Hoare out-of-range pointers, crossing boundary, PartitionInfoPanel, ComparisonPanel, and Workspace controls', async () => {
    localStorage.setItem(
      'algolens_settings_v1',
      JSON.stringify({ reducedMotion: true, showLabels: true, showIndices: true })
    );

    const frames = validateFrames(
      quickSortHoareAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10])
    );
    const initPtrFrame = frames.find((f) => f.metadata.partition.stage === 'init-pointers');
    const crossingFrame = frames.find(
      (f) => f.metadata.partition.stage === 'crossing-check' && f.metadata.partition.crossingCheck?.crossed
    );

    const { rerender } = renderWithProviders(
      <div>
        <ArrayVisualizer
          state={initPtrFrame.state}
          activeIds={initPtrFrame.activeIds}
          comparisonIds={initPtrFrame.comparisonIds}
          modifiedIds={initPtrFrame.modifiedIds}
          finalizedIds={initPtrFrame.finalizedIds}
          operationType={initPtrFrame.operationType}
          metadata={initPtrFrame.metadata}
        />
        <PartitionInfoPanel partition={initPtrFrame.metadata.partition} />
      </div>
    );

    expect(document.documentElement.classList.contains('reduced-motion')).toBe(true);
    expect(screen.getByTestId('hoare-i-outside')).toBeInTheDocument();
    expect(screen.getByTestId('hoare-j-outside')).toBeInTheDocument();
    expect(screen.getByText('Hoare Partition State')).toBeInTheDocument();

    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <div>
              <ArrayVisualizer
                state={crossingFrame.state}
                activeIds={crossingFrame.activeIds}
                comparisonIds={crossingFrame.comparisonIds}
                modifiedIds={crossingFrame.modifiedIds}
                finalizedIds={crossingFrame.finalizedIds}
                operationType={crossingFrame.operationType}
                metadata={crossingFrame.metadata}
              />
              <PartitionInfoPanel partition={crossingFrame.metadata.partition} />
            </div>
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.getByTestId('hoare-crossing-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('hoare-boundary-line')).toBeInTheDocument();
    expect(screen.getByTestId('hoare-crossing-detail')).toBeInTheDocument();

    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <AlgorithmWorkspace adapter={quickSortHoareAdapter} />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: 'Quick Sort (Hoare Partition)' })).toBeInTheDocument();
    expect(screen.getByTestId('quicksort-comparison-panel')).toBeInTheDocument();
    expect(screen.getByTestId('quicksort-metrics-comparison-table')).toBeInTheDocument();
    expect(screen.queryByTestId('aux-arrays-idle')).not.toBeInTheDocument();

    // Switch to descending order via Desc button and check educational variant notice
    fireEvent.click(screen.getByRole('button', { name: /desc/i }));
    expect(screen.getByTestId('descending-variant-badge')).toBeInTheDocument();

    // Standalone comparison panel check
    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <QuickSortComparisonPanel activeScheme="hoare" />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByText('31')).toBeInTheDocument();
    expect(screen.getByText('11')).toBeInTheDocument();

    localStorage.removeItem('algolens_settings_v1');
    document.documentElement.classList.remove('reduced-motion');

    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });
});
