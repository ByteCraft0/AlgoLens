import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, useTheme } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { SortingExplorerPage } from '../pages/SortingExplorerPage.jsx';
import { SearchingExplorerPage } from '../pages/SearchingExplorerPage.jsx';
import { MatrixVisualizer } from '../visualizers/MatrixVisualizer.jsx';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import tailwindConfig from '../../tailwind.config.js';

function ThemeToggleHarness() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" data-testid="toggle-theme-btn" onClick={toggleTheme}>
      theme:{theme}
    </button>
  );
}

function renderWithProviders(ui) {
  return render(
    <ThemeProvider>
      <SettingsProvider>{ui}</SettingsProvider>
    </ThemeProvider>
  );
}

describe('Phase 02.2.1 SourceCodePanel Native Integration, Metadata, Race Guards & Error Handling', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('displays native filename, relative path, language metadata, and downloads the displayed native file', async () => {
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-native-source');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderWithProviders(
      <SourceCodePanel
        algorithmId="bubble-sort"
        codeMap={bubbleSortAdapter.code}
        activeLine={{ c: 9, cpp: 10, javascript: 7, python: 7, java: 8 }}
      />
    );

    expect(screen.getByTestId('source-metadata-bar')).toBeInTheDocument();
    expect(screen.getByTestId('source-language-label')).toHaveTextContent('JavaScript');
    expect(screen.getByTestId('source-filename')).toHaveTextContent('bubble_sort.js');
    expect(screen.getByTestId('source-relative-path')).toHaveTextContent('implementations/javascript/bubble_sort.js');

    // Switch to Java during playback and verify metadata + active line update cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Java' }));
    expect(screen.getByTestId('source-language-label')).toHaveTextContent('Java');
    expect(screen.getByTestId('source-filename')).toHaveTextContent('BubbleSort.java');
    expect(screen.getByTestId('source-relative-path')).toHaveTextContent('implementations/java/BubbleSort.java');
    expect(screen.getByText('Active Line: 8')).toBeInTheDocument();

    // Download native file
    fireEvent.click(screen.getByTestId('download-source-btn'));
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-native-source');

    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('prevents stale async source responses from overwriting a newer language selection', async () => {
    const resolvers = {};
    const customLoader = vi.fn(
      (id, lang) =>
        new Promise((resolve) => {
          resolvers[lang] = resolve;
        })
    );

    renderWithProviders(
      <SourceCodePanel
        algorithmId="bubble-sort"
        sourceLoader={customLoader}
        activeLine={{ javascript: 7, python: 7, java: 8 }}
      />
    );

    // Switch rapidly: JavaScript (pending) -> Python (slow) -> Java (fast)
    fireEvent.click(screen.getByRole('button', { name: 'Python' }));
    fireEvent.click(screen.getByRole('button', { name: 'Java' }));

    await act(async () => {
      resolvers.java('// JAVA_FAST_RESULT\npublic class BubbleSort {}');
    });

    expect(screen.getByTestId('source-language-label')).toHaveTextContent('Java');
    expect(screen.getByTestId('source-filename')).toHaveTextContent('BubbleSort.java');

    // Now resolve stale Python promise AFTER Java already settled
    await act(async () => {
      resolvers.python('# STALE_PYTHON_RESPONSE');
    });

    // Metadata and active language must remain Java, never overwritten by stale Python
    expect(screen.getByTestId('source-language-label')).toHaveTextContent('Java');
    expect(screen.getByTestId('source-filename')).toHaveTextContent('BubbleSort.java');
    expect(screen.getByTestId('source-relative-path')).toHaveTextContent('implementations/java/BubbleSort.java');
  });

  it('displays an explicit error state on native source loading failure instead of stale code', async () => {
    const failingLoader = vi.fn().mockRejectedValue(new Error('Simulated native read failure'));

    renderWithProviders(
      <SourceCodePanel algorithmId="bubble-sort" sourceLoader={failingLoader} />
    );

    await waitFor(() => {
      expect(screen.getByTestId('source-load-error')).toBeInTheDocument();
    });
    expect(screen.getByTestId('source-load-error')).toHaveTextContent(/Simulated native read failure/i);
    expect(screen.getByTestId('download-source-btn')).toBeDisabled();
    expect(screen.getByLabelText('Copy code')).toBeDisabled();
  });

  it('supports copy to clipboard, copy/download error handling, and expand/collapse toggle', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      throw new Error('Blob URL creation blocked');
    });
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { container } = renderWithProviders(
      <SourceCodePanel algorithmId="bubble-sort" codeMap={bubbleSortAdapter.code} />
    );

    const copyBtn = screen.getByLabelText('Copy code');
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    expect(writeText).toHaveBeenCalledWith(bubbleSortAdapter.code.javascript);

    // Download failure catch path must warn gracefully without throwing
    fireEvent.click(screen.getByTestId('download-source-btn'));
    expect(warnSpy).toHaveBeenCalledWith('Source download failed:', expect.any(Error));

    // Expand / Collapse panel toggle
    const expandBtn = screen.getByLabelText('Expand panel');
    fireEvent.click(expandBtn);
    expect(container.querySelector('.fixed.inset-4')).not.toBeNull();
    fireEvent.click(screen.getByLabelText('Collapse panel'));
    expect(container.querySelector('.fixed.inset-4')).toBeNull();
  });

  it('synchronizes light theme variant across document root and SourceCodePanel surfaces', async () => {
    // Regression guard: tailwind.config.js must register a custom `light` variant plugin for html.light
    const registeredVariants = [];
    expect(Array.isArray(tailwindConfig.plugins)).toBe(true);
    expect(tailwindConfig.plugins.length).toBeGreaterThan(0);
    tailwindConfig.plugins.forEach((pluginFn) => {
      pluginFn({
        addVariant: (name, selector) => registeredVariants.push({ name, selector }),
      });
    });
    expect(registeredVariants).toContainEqual({
      name: 'light',
      selector: 'html.light &',
    });

    localStorage.setItem('algolens_theme', 'dark');
    const { container } = renderWithProviders(
      <>
        <ThemeToggleHarness />
        <SourceCodePanel algorithmId="bubble-sort" codeMap={bubbleSortAdapter.code} />
      </>
    );

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(screen.getByTestId('source-metadata-bar').className).toContain('light:bg-[#F6F8FA]');
    expect(container.firstElementChild.nextElementSibling.className).toContain('light:bg-[#FFFFFF]');

    fireEvent.click(screen.getByTestId('toggle-theme-btn'));
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(screen.getByTestId('toggle-theme-btn')).toHaveTextContent('theme:light');

    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('applies explicit light-mode utility tokens across SortingExplorerPage cards and controls', () => {
    renderWithProviders(
      <MemoryRouter>
        <ThemeToggleHarness />
        <SortingExplorerPage />
      </MemoryRouter>
    );

    if (!document.documentElement.classList.contains('light')) {
      fireEvent.click(screen.getByTestId('toggle-theme-btn'));
    }
    expect(document.documentElement.classList.contains('light')).toBe(true);
    const heading = screen.getByRole('heading', { name: 'Sorting Algorithm Explorer' });
    expect(heading.className).toContain('light:text-[#1F2328]');
    const card = screen.getByTestId('explorer-card-bubble-sort');
    expect(card.className).toContain('light:bg-white');
    expect(card.className).toContain('light:border-[#D0D7DE]');
  });

  it('maintains accessible light-mode contrast on SearchingExplorerPage pills and MatrixVisualizer active probe', () => {
    renderWithProviders(
      <MemoryRouter>
        <ThemeToggleHarness />
        <SearchingExplorerPage />
        <MatrixVisualizer
          state={[[10, 20], [15, 25]]}
          matrixMeta={{ activeRow: 0, activeCol: 1, eliminatedRows: [], eliminatedCols: [], direction: 'left' }}
        />
      </MemoryRouter>
    );

    if (!document.documentElement.classList.contains('light')) {
      fireEvent.click(screen.getByTestId('toggle-theme-btn'));
    }
    expect(document.documentElement.classList.contains('light')).toBe(true);

    const plannedPill = screen.getByText(/Sliding Window & String Matching Remain Planned/i);
    expect(plannedPill.className).toContain('light:bg-white');
    expect(plannedPill.className).toContain('light:border-[#D0D7DE]');

    const probeCell = screen.getByTestId('matrix-cell-0-1');
    expect(probeCell.className).toContain('light:bg-amber-100');
    expect(probeCell.className).toContain('light:text-amber-900');
  });
});
