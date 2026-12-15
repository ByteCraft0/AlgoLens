import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { enableMockAuthSession, cleanupMockAuthSession } from './helpers/mockAuthSession.js';
import { MemoryRouter } from 'react-router-dom';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { SortingExplorerPage } from '../pages/SortingExplorerPage.jsx';
import { SortingComparisonPage } from '../pages/SortingComparisonPage.jsx';
import { PartitionInfoPanel } from '../visualizers/PartitionInfoPanel.jsx';
import { ExecutionStatsPanel } from '../components/workspace/ExecutionStatsPanel.jsx';
import App from '../App.jsx';

describe('Phase 01.COMPLETE UI Integration: Explorer, Comparison Lab, Lazy Workspaces & Panels', () => {
  it('renders SortingExplorerPage with all 25 available algorithms and supports filtering and search', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <SortingExplorerPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Sorting Algorithm Explorer' })).toBeInTheDocument();
    expect(screen.getByText(/Phase 01\.COMPLETE • 25 \/ 25 Implemented/i)).toBeInTheDocument();
    expect(screen.getByText(/0 Planned Sorting Remaining/i)).toBeInTheDocument();
    expect(screen.getByTestId('explorer-card-tim-sort')).toBeInTheDocument();
    expect(screen.getByTestId('explorer-card-intro-sort')).toBeInTheDocument();
    expect(screen.getByTestId('explorer-card-bitonic-sort')).toBeInTheDocument();

    // Filter to Sorting Network (2 algorithms)
    await user.click(screen.getByRole('button', { name: 'Sorting Network' }));
    expect(screen.getByTestId('explorer-card-bitonic-sort')).toBeInTheDocument();
    expect(screen.getByTestId('explorer-card-odd-even-sort')).toBeInTheDocument();
    expect(screen.queryByTestId('explorer-card-tim-sort')).not.toBeInTheDocument();

    // Filter to Hybrid + search "Intro"
    await user.click(screen.getByRole('button', { name: 'Hybrid' }));
    expect(screen.getByTestId('explorer-card-tim-sort')).toBeInTheDocument();
    expect(screen.getByTestId('explorer-card-intro-sort')).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search sorting algorithms');
    await user.type(searchInput, 'Intro');
    expect(screen.getByTestId('explorer-card-intro-sort')).toBeInTheDocument();
    expect(screen.queryByTestId('explorer-card-tim-sort')).not.toBeInTheDocument();
  });

  it('renders SortingComparisonPage, executes comparisons async, reports incompatible domains, and steps sync playback', async () => {
    const user = userEvent.setup();
    render(
      <SettingsProvider>
        <MemoryRouter>
          <SortingComparisonPage />
        </MemoryRouter>
      </SettingsProvider>
    );

    expect(screen.getByRole('heading', { name: 'Sorting Comparison Laboratory' })).toBeInTheDocument();

    // Wait for initial default comparison to populate
    expect(await screen.findByRole('link', { name: 'TimSort' })).toBeInTheDocument();
    expect(screen.getByText(/Synchronized Side-by-Side Execution Preview/i)).toBeInTheDocument();

    // Select Bitonic Sort + enter negative & odd-length array to trigger domain incompatibility reporting
    await user.click(screen.getByRole('button', { name: 'Bitonic Sort' }));
    await user.click(screen.getByRole('button', { name: 'Radix Sort' }));
    const arrayField = screen.getByLabelText('Shared comparison input array');
    await user.clear(arrayField);
    await user.type(arrayField, '10, -4, 7, 2, 1');
    await user.click(screen.getByRole('button', { name: 'Run Comparison' }));

    const skippedBox = await screen.findByTestId('comparison-skipped-box');
    expect(skippedBox).toHaveTextContent(/Bitonic Sort/i);
    expect(skippedBox).toHaveTextContent(/Radix Sort/i);

    // Step synchronized playback forward & reset
    await user.click(screen.getByLabelText('Next synchronized step'));
    await user.click(screen.getByLabelText('Reset synchronized playback'));
  });

  it('renders PartitionInfoPanel for Dutch National Flag three-way Quick Sort and extended stats cards', () => {
    render(
      <PartitionInfoPanel
        partition={{
          scheme: 'three-way',
          low: 0,
          high: 6,
          lt: 2,
          i: 4,
          gt: 5,
          pivotIndex: 0,
          pivotValue: 20,
          actionLabel: 'Three-Way Swapping arr[i] == pivot scan',
          regions: { lessThanPivot: 2, equalToPivot: 2, greaterThanPivot: 1 },
        }}
      />
    );

    expect(screen.getByText(/Three-Way \(Dutch Flag\) Partition State/i)).toBeInTheDocument();
    expect(screen.getByTestId('partition-pointer-i')).toHaveTextContent('lt=2, i=4');
    expect(screen.getByTestId('partition-pointer-j')).toHaveTextContent('gt = 5');
    expect(screen.getByText(/\[lt\.\.i-1\]: == pivot/i)).toBeInTheDocument();

    render(
      <ExecutionStatsPanel
        stats={{
          comparisons: 12,
          swaps: 4,
          reads: 24,
          writes: 8,
          custom: {
            naturalRuns: 3,
            mergeOperations: 2,
            fallbackActivations: 1,
            treeInsertions: 6,
          },
        }}
        complexity={{ time: { best: 'O(n)', average: 'O(n log n)', worst: 'O(n log n)' }, space: { auxiliary: 'O(n)' } }}
        currentStep={0}
        totalSteps={12}
      />
    );

    expect(screen.getByTestId('custom-stat-naturalRuns')).toHaveTextContent('3');
    expect(screen.getByTestId('custom-stat-mergeOperations')).toHaveTextContent('2');
    expect(screen.getByTestId('custom-stat-fallbackActivations')).toHaveTextContent('1');
    expect(screen.getByTestId('custom-stat-treeInsertions')).toHaveTextContent('6');
  });

  it('routes cleanly through App for lazy-loaded TimSort and Sorting Explorer pages', async () => {
    enableMockAuthSession();
    try {
      const user = userEvent.setup();
      window.location.hash = '#/workspace/sorting/tim-sort';
      render(<App />);

      expect(
        await screen.findByRole(
          'heading',
          { name: 'TimSort' },
          { timeout: 5000 }
        )
      ).toBeInTheDocument();
      expect(screen.getByTestId('sorting-algorithm-select')).toHaveValue('tim-sort');
      await waitFor(() => {
        expect(screen.queryByTestId('sorting-workspace-loading')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('link', { name: /Explorer \(25\)/i }));
      expect(
        await screen.findByRole('heading', { name: 'Sorting Algorithm Explorer' }, { timeout: 10000 })
      ).toBeInTheDocument();
    } finally {
      cleanupMockAuthSession();
    }
  }, 15000);
});
