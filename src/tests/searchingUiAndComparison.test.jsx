import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { enableMockAuthSession, cleanupMockAuthSession } from './helpers/mockAuthSession.js';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { SearchingExplorerPage } from '../pages/SearchingExplorerPage.jsx';
import { SearchingComparisonPage } from '../pages/SearchingComparisonPage.jsx';
import { compareSearchingAdaptersAsync } from '../algorithms/searching/searchingComparisonLab.js';
import { SEARCHING_INDEX } from '../algorithms/searching/searchingIndex.js';
import App from '../App.jsx';

describe('Phase 02.1 Searching Explorer, Comparison Lab, Routing & UI Controls', () => {
  beforeEach(() => {
    enableMockAuthSession();
    localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
  });

  afterEach(() => {
    cleanupMockAuthSession();
  });
  it('renders SearchingExplorerPage with all 20 searching modules and supports search & filtering', () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <SearchingExplorerPage />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: /Searching Algorithm Explorer/i })).toBeInTheDocument();
    expect(screen.getByText(/20 \/ 20 Searching Modules/i)).toBeInTheDocument();
    expect(screen.getByTestId('searching-explorer-card-linear-search')).toBeInTheDocument();
    expect(screen.getByTestId('searching-explorer-card-sorted-matrix-search')).toBeInTheDocument();

    // Filter by 2D Matrix
    fireEvent.click(screen.getByRole('button', { name: '2D Matrix' }));
    expect(screen.getByTestId('searching-explorer-card-sorted-matrix-search')).toBeInTheDocument();
    expect(screen.queryByTestId('searching-explorer-card-linear-search')).not.toBeInTheDocument();

    // Reset to All and search "galloping"
    fireEvent.click(screen.getByRole('button', { name: 'All (20)' }));
    fireEvent.change(screen.getByLabelText('Search searching algorithms'), {
      target: { value: 'galloping' },
    });
    expect(screen.getByTestId('searching-explorer-card-galloping-search')).toBeInTheDocument();
    expect(screen.queryByTestId('searching-explorer-card-linear-search')).not.toBeInTheDocument();
  });

  it('compares compatible searching algorithms, skips incompatible domains, and explains mixed result semantics', async () => {
    // Programmatic comparison across mixed result semantics + incompatible 2D matrix
    const mixed = await compareSearchingAdaptersAsync(
      ['first-occurrence-search', 'lower-bound', 'upper-bound'],
      { array: [2, 5, 5, 5, 8], target: 5 }
    );
    expect(mixed.hasMixedResultSemantics).toBe(true);
    expect(mixed.results.map((r) => r.searchResult.index ?? r.searchResult.insertionIndex)).toEqual([
      1, 1, 4,
    ]);

    const unsortedSkip = await compareSearchingAdaptersAsync(
      ['linear-search', 'binary-search-iterative', 'sorted-matrix-search'],
      { array: [30, 10, 20], target: 20 }
    );
    expect(unsortedSkip.results).toHaveLength(1);
    expect(unsortedSkip.results[0].id).toBe('linear-search');
    expect(unsortedSkip.skipped).toHaveLength(2);

    render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <SearchingComparisonPage />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(
      screen.getByRole('heading', { name: /Searching Comparison Laboratory/i })
    ).toBeInTheDocument();
    expect(await screen.findByText('Linear Search')).toBeInTheDocument();

    // Switch preset to Unsorted (8): Binary Search and Jump Search should skip cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Unsorted (8)' }));
    expect(await screen.findByTestId('searching-comparison-skipped-box')).toBeInTheDocument();

    // Switch preset to Duplicates (9) and select Duplicate Boundaries (3)
    fireEvent.click(screen.getByRole('button', { name: 'Duplicates (9)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Boundaries (3)' }));
    expect(await screen.findByTestId('searching-mixed-semantics-notice')).toBeInTheDocument();

    // Step synchronized playback forward & restart
    fireEvent.click(screen.getByLabelText('Next synchronized step'));
    expect(screen.getByText(/Step 2 \/ .* Target:/i)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Restart synchronized playback'));
    expect(screen.getByText(/Step 1 \/ .* Target:/i)).toBeInTheDocument();
  });

  it('routes through App for searching workspaces, rejects unsorted input without silent mutation, and supports explicit sort action', async () => {
    window.location.hash = '#/workspace/searching/binary-search-iterative';
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Iterative Binary Search' }, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('search-range-panel', {}, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('search-result-panel', {}, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('search-formula-panel', {}, { timeout: 4000 })
    ).toBeInTheDocument();

    // Enter unsorted array -> must reject and show explicit Sort Input Ascending button
    const arrayInput = await screen.findByLabelText('Search input array', {}, { timeout: 4000 });
    fireEvent.change(arrayInput, { target: { value: '30, 10, 20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply Input' }));

    expect(await screen.findByTestId('searching-validation-error')).toBeInTheDocument();
    expect(arrayInput.value).toBe('30, 10, 20'); // Never silently mutated!

    // Click explicit user-controlled sort action
    fireEvent.click(screen.getByTestId('explicit-sort-ascending-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('searching-validation-error')).not.toBeInTheDocument();
    });
    expect(arrayInput.value).toBe('10, 20, 30');

    // Language tab switching works on searching workspace (all 5 languages)
    fireEvent.click(screen.getByRole('button', { name: 'C' }));
    fireEvent.click(screen.getByRole('button', { name: 'C++' }));
    fireEvent.click(screen.getByRole('button', { name: 'JavaScript' }));
    fireEvent.click(screen.getByRole('button', { name: 'Python' }));
    fireEvent.click(screen.getByRole('button', { name: 'Java' }));
  }, 15000);

  it('renders Recursive Binary Search call stack/recursion tree and 2D Matrix Visualizer routes cleanly', async () => {
    window.location.hash = '#/workspace/searching/binary-search-recursive';
    const { unmount } = render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Recursive Binary Search' })
    ).toBeInTheDocument();
    expect((await screen.findAllByTestId('call-stack-panel')).length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('recursion-tree-panel').length).toBeGreaterThan(0);
    unmount();

    window.location.hash = '#/workspace/searching/sorted-matrix-search';
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'Search in Sorted 2D Matrix' }, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('matrix-visualizer', {}, { timeout: 4000 })
    ).toBeInTheDocument();
  });

  it('renders SearchBlockVisualizer on Jump Search route cleanly', async () => {
    window.location.hash = '#/workspace/searching/jump-search';
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'Jump Search' }, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('search-block-visualizer', {}, { timeout: 4000 })
    ).toBeInTheDocument();
  });

  it('supports target editing to Not Found, Lower Bound tail insertion (n), light/dark theme toggle, and reduced motion', async () => {
    window.location.hash = '#/workspace/searching/linear-search';
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Linear Search' })
    ).toBeInTheDocument();
    const targetInput = await screen.findByLabelText('Search target value');
    fireEvent.change(targetInput, { target: { value: '999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply Input' }));

    // Step to completion and confirm Not Found state renders
    const stepNext = await screen.findByLabelText('Next step');
    for (let i = 0; i < 20; i++) {
      fireEvent.click(stepNext);
    }
    expect(await screen.findByTestId('search-result-panel')).toHaveTextContent(/Not Found/i);

    // Toggle theme Light -> Dark and toggle Reduced Motion setting
    fireEvent.click(screen.getByLabelText('Switch to light mode'));
    expect(screen.getByLabelText('Switch to dark mode')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Switch to dark mode'));

    fireEvent.click(screen.getByLabelText('Application Settings'));
    const dialog = await screen.findByRole('dialog', { name: 'Application Settings' });
    const checkboxes = dialog.querySelectorAll('input[type="checkbox"]');
    expect(checkboxes.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(checkboxes[0]);
    expect(checkboxes[0].checked).toBe(true);
    fireEvent.click(screen.getByLabelText('Close settings'));
  });

  it('displays insertion boundary n and ins=k badge on Lower Bound tail search', async () => {
    window.location.hash = '#/workspace/searching/lower-bound';
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'Lower Bound' })
    ).toBeInTheDocument();
    const targetInput = await screen.findByLabelText('Search target value');
    fireEvent.change(targetInput, { target: { value: '999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply Input' }));

    const stepNext = await screen.findByLabelText('Next step');
    for (let i = 0; i < 15; i++) {
      fireEvent.click(stepNext);
    }
    const resultPanel = await screen.findByTestId('search-result-panel');
    expect(resultPanel).toHaveTextContent(/Insertion Boundary/i);
    expect(resultPanel).toHaveTextContent(/9/);
  });

  it.each(SEARCHING_INDEX.map((e) => [e.slug, e.name]))(
    'navigates to %s workspace (%s) and renders result panel & playback cleanly',
    async (slug, name) => {
      window.location.hash = `#/workspace/searching/${slug}`;
      render(<App />);
      expect(await screen.findByRole('heading', { name }, { timeout: 4000 })).toBeInTheDocument();
      expect(
        await screen.findByTestId('search-result-panel', {}, { timeout: 4000 })
      ).toBeInTheDocument();
      fireEvent.click(await screen.findByLabelText('Next step', {}, { timeout: 4000 }));
      fireEvent.click(screen.getByLabelText('Restart'));
    }
  );
});
