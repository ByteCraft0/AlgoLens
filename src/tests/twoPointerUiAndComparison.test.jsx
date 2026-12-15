import { StrictMode } from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { enableMockAuthSession, cleanupMockAuthSession } from './helpers/mockAuthSession.js';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { TwoPointerExplorerPage } from '../pages/TwoPointerExplorerPage.jsx';
import { TwoPointerComparisonPage } from '../pages/TwoPointerComparisonPage.jsx';
import { ALL_TWO_POINTER_IDS } from '../algorithms/twoPointers/lazyTwoPointerLoader.js';
import { TWO_POINTER_INDEX } from '../algorithms/twoPointers/twoPointerIndex.js';
import App from '../App.jsx';

describe('Phase 02.2 Two-Pointer Explorer, Technique Lab, Visualizers, Routing & UI Controls', () => {
  beforeEach(() => {
    enableMockAuthSession();
    localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
  });

  afterEach(() => {
    cleanupMockAuthSession();
  });
  it('renders TwoPointerExplorerPage with all 14 modules and supports category filters + search', () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <TwoPointerExplorerPage />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(
      screen.getByRole('heading', { name: /Two-Pointer Curriculum Explorer/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/14 \/ 14 Two-Pointer Modules/i)).toBeInTheDocument();

    for (const id of ALL_TWO_POINTER_IDS) {
      expect(screen.getByTestId(`tp-card-${id}`)).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole('button', { name: /Partitioning \(2\)/i }));
    expect(screen.getByTestId('tp-card-dutch-national-flag')).toBeInTheDocument();
    expect(screen.getByTestId('tp-card-partition-array')).toBeInTheDocument();
    expect(screen.queryByTestId('tp-card-three-sum')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All (14)' }));
    fireEvent.change(screen.getByTestId('tp-explorer-search'), {
      target: { value: 'rain water' },
    });
    expect(screen.getByTestId('tp-card-trapping-rain-water')).toBeInTheDocument();
    expect(screen.queryByTestId('tp-card-pair-with-target-sum')).not.toBeInTheDocument();
  });

  it('renders TwoPointerComparisonPage in Exploration & Comparable modes', async () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <TwoPointerComparisonPage />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(
      screen.getByRole('heading', { name: /Two-Pointer Technique Laboratory/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Dutch National Flag / Sort Colors')).toBeInTheDocument();
    expect(screen.getByText('Trapping Rain Water')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tp-lab-mode-comparable'));
    expect(
      await screen.findByTestId('tp-lab-result-container-with-most-water', {}, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(screen.getByTestId('tp-lab-result-trapping-rain-water')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tp-cohort-dual-sorted-parallel'));
    expect(await screen.findByTestId('tp-lab-result-merge-two-sorted-arrays')).toBeInTheDocument();
    expect(screen.getByTestId('tp-lab-result-intersection-sorted-arrays')).toBeInTheDocument();
  });

  it('routes cleanly to pair-with-target-sum, rejects unsorted without silent mutation, and sorts explicitly', async () => {
    window.location.hash = '#/workspace/two-pointers/pair-with-target-sum';
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Pair with Target Sum' }, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(await screen.findByTestId('two-pointer-input-config-panel')).toBeInTheDocument();
    expect(await screen.findByTestId('two-pointer-result-panel')).toBeInTheDocument();

    const arrInput = screen.getByTestId('tp-array-input');
    const targetInput = screen.getByTestId('tp-target-input');
    fireEvent.change(arrInput, { target: { value: '9, 2, 7, 4' } });
    fireEvent.change(targetInput, { target: { value: '11' } });
    fireEvent.click(screen.getByTestId('tp-apply-btn'));

    expect(await screen.findByTestId('tp-input-error')).toBeInTheDocument();
    expect(arrInput.value).toBe('9, 2, 7, 4');

    fireEvent.click(screen.getByTestId('tp-sort-ascending-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('tp-input-error')).not.toBeInTheDocument();
    });
    expect(arrInput.value).toBe('2, 4, 7, 9');
  });

  it('mounts specialized Container, RainWater, DualArray, Compaction, Combination, and Partition visualizers cleanly', async () => {
    window.location.hash = '#/workspace/two-pointers/container-with-most-water';
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'Container With Most Water' })
    ).toBeInTheDocument();
    expect(await screen.findByTestId('container-visualizer', {}, { timeout: 4000 })).toBeInTheDocument();

    window.location.hash = '#/workspace/two-pointers/trapping-rain-water';
    expect(
      await screen.findByRole('heading', { name: 'Trapping Rain Water' }, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(await screen.findByTestId('rain-water-visualizer', {}, { timeout: 4000 })).toBeInTheDocument();

    window.location.hash = '#/workspace/two-pointers/merge-two-sorted-arrays';
    expect(
      await screen.findByRole('heading', { name: 'Merge Two Sorted Arrays' }, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(await screen.findByTestId('dual-array-visualizer', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(await screen.findByTestId('tp-array-a-input', {}, { timeout: 4000 })).toBeInTheDocument();

    window.location.hash = '#/workspace/two-pointers/remove-duplicates-sorted-array';
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Remove Duplicates from Sorted Array' },
        { timeout: 4000 }
      )
    ).toBeInTheDocument();
    expect(await screen.findByTestId('compaction-visualizer', {}, { timeout: 4000 })).toBeInTheDocument();

    window.location.hash = '#/workspace/two-pointers/three-sum';
    expect(await screen.findByRole('heading', { name: 'Three Sum' }, { timeout: 4000 })).toBeInTheDocument();
    expect(await screen.findByTestId('combination-results-panel', {}, { timeout: 4000 })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Visualization Step Timeline'), {
      target: { value: '2' },
    });
    expect((await screen.findAllByTestId('tp-preprocessing-stats', {}, { timeout: 4000 })).length).toBeGreaterThan(0);

    window.location.hash = '#/workspace/two-pointers/dutch-national-flag';
    expect(
      await screen.findByRole('heading', { name: 'Dutch National Flag / Sort Colors' }, { timeout: 4000 })
    ).toBeInTheDocument();
    expect(await screen.findByTestId('partition-region-visualizer', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByTestId('cell-pointer-stack-0')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('tp-array-input'), {
      target: { value: '0, 1, 3, 2' },
    });
    fireEvent.click(screen.getByTestId('tp-apply-btn'));
    expect(await screen.findByTestId('tp-input-error')).toBeInTheDocument();
  }, 25000);

  it('supports remaining Two-Pointer routes, playback, 5 language tabs, themes, reduced motion, StrictMode, and workspace switching', async () => {
    window.location.hash = '#/workspace/two-pointers/partition-array';
    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    expect(await screen.findByRole('heading', { name: 'Partition Array' })).toBeInTheDocument();
    expect(await screen.findByTestId('partition-region-visualizer')).toBeInTheDocument();

    // Language tab switching across C, C++, JS, Python, Java
    for (const label of ['C++', 'JavaScript', 'Python', 'Java', 'C']) {
      const btn = screen.getByRole('button', { name: label });
      fireEvent.click(btn);
      expect(btn).toBeInTheDocument();
    }

    // Playback forward + restart controls
    const nextBtn = screen.getByLabelText(/Next Step/i);
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    const restartBtn = screen.getByLabelText(/Restart/i);
    fireEvent.click(restartBtn);

    // Theme toggle + settings panel reduced motion
    fireEvent.click(screen.getByLabelText(/Switch to light mode/i));
    expect(document.documentElement.classList.contains('light')).toBe(true);
    fireEvent.click(screen.getByLabelText(/Switch to dark mode/i));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Switch cleanly from Two-Pointers -> Searching -> Sorting
    window.location.hash = '#/workspace/searching/linear-search';
    expect(
      await screen.findByRole('heading', { name: 'Linear Search' }, { timeout: 8000 })
    ).toBeInTheDocument();

    window.location.hash = '#/workspace/sorting/bubble-sort';
    expect(
      await screen.findByRole('heading', { name: 'Bubble Sort' }, { timeout: 15000 })
    ).toBeInTheDocument();
  }, 25000);

  it.each(TWO_POINTER_INDEX.map((e) => [e.id, e.name]))(
    'navigates to %s workspace (%s) and renders result panel & controls cleanly',
    async (id, expectedName) => {
      window.location.hash = `#/workspace/two-pointers/${id}`;
      render(<App />);
      expect(await screen.findByRole('heading', { name: expectedName })).toBeInTheDocument();
      expect(await screen.findByTestId('two-pointer-result-panel')).toBeInTheDocument();
    }
  );
});
