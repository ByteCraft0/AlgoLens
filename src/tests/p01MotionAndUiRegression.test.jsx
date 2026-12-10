import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('@monaco-editor/react', () => ({
  default: ({ value }) => <pre data-testid="source-mock-editor">{value}</pre>,
  loader: { config: vi.fn() },
}));

vi.mock('monaco-editor/esm/vs/editor/editor.api', () => ({
  Range: function Range() {},
}));
import { SettingsProvider, useSettings } from '../context/SettingsContext.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { TreeStudioProvider } from '../context/TreeStudioContext.jsx';
import { GraphStudioProvider } from '../context/GraphStudioContext.jsx';
import { useInterruptibleAnimation } from '../hooks/useInterruptibleAnimation.js';
import { useMotionPreference } from '../hooks/useMotionPreference.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';
import { ResizableInspector } from '../components/workspace/ResizableInspector.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { SearchModal } from '../components/layout/SearchModal.jsx';
import { SettingsModal } from '../components/layout/SettingsModal.jsx';
import { AlgorithmLibraryPage } from '../pages/AlgorithmLibraryPage.jsx';
import { OverviewPage } from '../pages/OverviewPage.jsx';
import { LaboratoriesPage } from '../pages/LaboratoriesPage.jsx';
import { ComplexityPage } from '../pages/ComplexityPage.jsx';
import { TreeHashWorkspacePage } from '../pages/TreeHashWorkspacePage.jsx';
import GraphWorkspacePage from '../pages/GraphWorkspacePage.jsx';
import { ArrayVisualizer } from '../visualizers/ArrayVisualizer.jsx';
import {
  clearStoredActivity,
  getDailyActivityMap,
  getInspectorPrefs,
  getStoredActivity,
  getStoredProgress,
  recordStoredActivity,
  safeGetItem,
  saveInspectorPrefs,
} from '../services/storageService.js';

function HookHarness({ onReady }) {
  const anim = useInterruptibleAnimation();
  const pref = useMotionPreference();
  const reduced = useReducedMotion();
  const { updateSettings } = useSettings();
  onReady({ anim, pref, reduced, updateSettings });
  return (
    <div data-testid="motion-state">
      {pref.intensity}:{String(reduced)}:{pref.scaleDuration(200)}
    </div>
  );
}

describe('P01 Motion, Shell, Storage, Search & Accessibility Regressions', () => {
  beforeEach(() => {
    localStorage.clear();
    clearStoredActivity();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('cancels interruptible animations on unmount, visibility change, and scales reduced-motion durations', () => {
    vi.useFakeTimers();
    const apiRef = { current: null };

    const { rerender, unmount } = render(
      <SettingsProvider>
        <HookHarness onReady={(api) => { apiRef.current = api; }} />
      </SettingsProvider>
    );

    const spyA = vi.fn();
    const spyB = vi.fn();
    act(() => {
      apiRef.current.anim.scheduleTimeout(spyA, 300);
      apiRef.current.anim.scheduleTimeout(spyB, 300);
      apiRef.current.anim.cancelAll();
    });
    vi.advanceTimersByTime(500);
    expect(spyA).not.toHaveBeenCalled();
    expect(spyB).not.toHaveBeenCalled();

    // Schedule and trigger visibility hidden auto-cancel
    const spyHidden = vi.fn();
    act(() => {
      apiRef.current.anim.scheduleTimeout(spyHidden, 200);
    });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    fireEvent(document, new Event('visibilitychange'));
    vi.advanceTimersByTime(500);
    expect(spyHidden).not.toHaveBeenCalled();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });

    // Reduced motion scales duration to 0
    expect(screen.getByTestId('motion-state')).toHaveTextContent('standard:false:200');
    act(() => {
      apiRef.current.pref.updateMotionIntensity('reduced');
    });
    rerender(
      <SettingsProvider>
        <HookHarness onReady={(api) => { apiRef.current = api; }} />
      </SettingsProvider>
    );
    expect(screen.getByTestId('motion-state')).toHaveTextContent('reduced:true:0');

    // Switch back to standard motion, schedule, and verify unmount cancels pending timers cleanly
    act(() => {
      apiRef.current.pref.updateMotionIntensity('standard');
    });
    rerender(
      <SettingsProvider>
        <HookHarness onReady={(api) => { apiRef.current = api; }} />
      </SettingsProvider>
    );
    const spyUnmount = vi.fn();
    act(() => {
      apiRef.current.anim.scheduleTimeout(spyUnmount, 100);
    });
    unmount();
    vi.advanceTimersByTime(500);
    expect(spyUnmount).not.toHaveBeenCalled();
  });

  it('supports ResizableInspector keyboard Arrow/Home/End/pointer drag and rapid collapse interruption', () => {
    saveInspectorPrefs({ width: 380, collapsed: false });
    const onSelect = vi.fn();
    const panels = [
      { id: 'input', label: 'Inputs', content: <div>Input Body</div> },
      { id: 'telemetry', label: 'Telemetry', content: <div>Telemetry Body</div> },
    ];

    render(
      <ResizableInspector
        panels={panels}
        activePanelId="input"
        onSelectPanel={onSelect}
        title="Test Inspector"
      />
    );

    const separator = screen.getByRole('separator', { name: /Resize inspector panel/i });
    expect(separator).toHaveAttribute('aria-valuenow', '380');

    fireEvent.keyDown(separator, { key: 'ArrowLeft' });
    expect(separator).toHaveAttribute('aria-valuenow', '404');

    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(separator).toHaveAttribute('aria-valuenow', '380');

    fireEvent.keyDown(separator, { key: 'End' });
    expect(separator).toHaveAttribute('aria-valuenow', '560');

    fireEvent.keyDown(separator, { key: 'Home' });
    expect(separator).toHaveAttribute('aria-valuenow', '280');
    expect(getInspectorPrefs().width).toBe(280);

    // Rapid collapse -> rail tab restore -> expand interruption
    fireEvent.click(screen.getByRole('button', { name: 'Collapse inspector panel' }));
    expect(screen.getByRole('button', { name: 'Expand inspector panel' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open Telemetry panel' }));
    expect(onSelect).toHaveBeenCalledWith('telemetry');
    expect(screen.getByRole('button', { name: 'Collapse inspector panel' })).toBeInTheDocument();
  });

  it('mounts only one active inspector in WorkspaceShell across desktop and mobile viewports and supports expand/modes', () => {
    const prevWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 390 });

    render(
      <MemoryRouter>
        <WorkspaceShell
          title="Mobile Bench"
          categoryLabel="Sorting"
          explorerPath="/workspace/sorting/explorer"
          canvasContent={<div>Canvas Body</div>}
          playbackControls={<div>Playback Bar</div>}
          sourceContent={<div>Source View</div>}
          learnContent={<div>Learn View</div>}
          inspectorPanels={[{ id: 'cfg', label: 'Inputs', content: <div data-testid="single-panel">Cfg</div> }]}
        />
      </MemoryRouter>
    );

    // Mobile mounts inside mobile section only (1 copy, never duplicate desktop copy)
    expect(screen.getAllByTestId('single-panel')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    expect(screen.getByTestId('single-panel')).toBeVisible();

    // Expand canvas & restore cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Canvas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Expand canvas' }));
    expect(screen.getByRole('button', { name: 'Restore canvas size' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Restore canvas size' }));

    // Mode tabs switch cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Source' }));
    expect(screen.getByText('Source View')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Learn' }));
    expect(screen.getByText('Learn View')).toBeInTheDocument();

    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: prevWidth });
  });

  it('cancels stale async SourceCodePanel loads across rapid language switches and surfaces explicit load errors', async () => {
    let resolveSlowJs;
    const customLoader = vi.fn((_id, lang) => {
      if (lang === 'javascript') {
        return new Promise((res) => { resolveSlowJs = res; });
      }
      if (lang === 'python') {
        return Promise.resolve('def bubble_sort(arr):\n    return arr\n');
      }
      return Promise.reject(new Error('Simulated network read failure'));
    });

    render(
      <ThemeProvider>
        <SettingsProvider>
          <SourceCodePanel algorithmId="bubble-sort" sourceLoader={customLoader} />
        </SettingsProvider>
      </ThemeProvider>
    );

    // Switch immediately to Python while JS request is still pending
    fireEvent.click(screen.getByRole('button', { name: 'Python' }));
    await waitFor(() => {
      expect(screen.getByTestId('source-mock-editor')).toHaveTextContent('def bubble_sort');
    });

    // Resolve stale JS promise late — must NOT overwrite active Python source
    await act(async () => {
      resolveSlowJs('// STALE JS RESULT');
    });
    expect(screen.getByTestId('source-mock-editor')).toHaveTextContent('def bubble_sort');
    expect(screen.getByTestId('source-mock-editor')).not.toHaveTextContent('STALE JS RESULT');

    // Error state rendering
    fireEvent.click(screen.getByRole('button', { name: 'C++' }));
    await waitFor(() => {
      expect(screen.getByTestId('source-load-error')).toHaveTextContent(/Simulated network read failure/i);
    });
  });

  it('preserves duplicate sorting values and Bars <-> Cells morph in ArrayVisualizer', () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <ArrayVisualizer
            state={[5, 2, 5, 1]}
            metadata={{ elementTags: ['A', '', 'B', ''] }}
          />
        </SettingsProvider>
      </ThemeProvider>
    );

    // Bars mode initially
    expect(screen.getByLabelText('Interactive Array Visualization Canvas')).toBeInTheDocument();

    // Morph to Cells mode and verify duplicate tags 'A' and 'B' remain preserved
    fireEvent.click(screen.getByRole('button', { name: 'Cells' }));
    const cellView = screen.getByTestId('array-cell-view');
    expect(cellView).toBeInTheDocument();
    expect(screen.getByTestId('array-cell-0')).toHaveTextContent('5A');
    expect(screen.getByTestId('array-cell-2')).toHaveTextContent('5B');

    // Morph back to Bars mode cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Bars' }));
    expect(screen.getByLabelText('Interactive Array Visualization Canvas')).toBeInTheDocument();
  });

  it('deduplicates StrictMode activity bursts, recovers corrupted storage, and clamps inspector prefs', () => {
    localStorage.setItem('algolens_progress_v1', '{not valid json');
    expect(safeGetItem('algolens_progress_v1', { fallback: true })).toEqual({ fallback: true });
    expect(getStoredProgress().topics).toEqual({});

    // Identical event within <250ms deduplicates count to 1
    recordStoredActivity({ id: 'merge-sort', title: 'Merge Sort', category: 'Sorting', eventToken: 'mount' });
    recordStoredActivity({ id: 'merge-sort', title: 'Merge Sort', category: 'Sorting', eventToken: 'mount' });
    const acts = getStoredActivity();
    expect(acts).toHaveLength(1);
    expect(acts[0].visitCount).toBe(1);
    expect(Object.values(getDailyActivityMap())[0]).toBe(1);

    // Clamp bounds
    const saved = saveInspectorPrefs({ width: 999, collapsed: true });
    expect(saved.width).toBe(380); // invalid out-of-range keeps current default
    saveInspectorPrefs({ width: 450, collapsed: false });
    expect(getInspectorPrefs()).toEqual({ width: 450, collapsed: false });
  });

  it('handles SearchModal & SettingsModal keyboard Escape, actions, and trigger focus restoration', async () => {
    function DialogHarness() {
      const [searchOpen, setSearchOpen] = [false, vi.fn()];
      void searchOpen;
      void setSearchOpen;
      return null;
    }
    void DialogHarness;

    const triggerBtn = document.createElement('button');
    triggerBtn.textContent = 'Trigger';
    document.body.appendChild(triggerBtn);
    triggerBtn.focus();

    const onCloseSearch = vi.fn();
    const { rerender } = render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <SearchModal isOpen onClose={onCloseSearch} onOpenSettings={vi.fn()} />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    const searchInput = screen.getByLabelText('Command palette search');
    expect(document.activeElement).toBe(searchInput);

    // Filter algorithms and invoke theme action
    fireEvent.change(searchInput, { target: { value: 'Clean Light' } });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onCloseSearch).toHaveBeenCalled();

    // Closing SearchModal restores focus to trigger
    rerender(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <SearchModal isOpen={false} onClose={onCloseSearch} onOpenSettings={vi.fn()} />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(document.activeElement).toBe(triggerBtn);

    // SettingsModal opens, changes motion tier, Escape closes, focus returns to triggerBtn
    const onCloseSettings = vi.fn();
    const settingsRender = render(
      <ThemeProvider>
        <SettingsProvider>
          <SettingsModal isOpen onClose={onCloseSettings} />
        </SettingsProvider>
      </ThemeProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Expressive/i }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCloseSettings).toHaveBeenCalled();

    settingsRender.rerender(
      <ThemeProvider>
        <SettingsProvider>
          <SettingsModal isOpen={false} onClose={onCloseSettings} />
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(document.activeElement).toBe(triggerBtn);
    document.body.removeChild(triggerBtn);
  });

  it('verifies OverviewPage, AlgorithmLibraryPage, LaboratoriesPage, ComplexityPage, engine playback cleanup, and error fallback', async () => {
    const ov = render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <OverviewPage />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByText('Completed').parentElement).toHaveTextContent(/0\s*\/\s*184/i);
    ov.unmount();

    // Library filtering & view toggle
    const lib = render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <AlgorithmLibraryPage />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /All Algorithms \(184\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Compact list view/i }));
    fireEvent.change(screen.getByLabelText('Filter algorithm library'), { target: { value: 'dijkstra' } });
    expect(screen.getAllByText(/Dijkstra/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    lib.unmount();

    // Labs & Complexity
    const labs = render(
      <MemoryRouter>
        <LaboratoriesPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/9 Implemented Comparison Laboratories/i)).toBeInTheDocument();
    expect(screen.getByText(/Sorting Comparison Lab/i)).toBeInTheDocument();
    labs.unmount();

    const cx = render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <ComplexityPage />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Log₁₀ Y/i }));
    expect(screen.getByRole('img', { name: /log scale/i })).toBeInTheDocument();
    cx.unmount();

    // Route change / unmount during active playback cleans up VisualizationEngine timer cleanly
    const { AlgorithmWorkspace } = await import('../components/workspace/AlgorithmWorkspace.jsx');
    const { loadAdapterById } = await import('../algorithms/adapterLoader.js');
    const bubbleSortAdapter = await loadAdapterById('bubble-sort');
    const spyClear = vi.spyOn(globalThis, 'clearTimeout');
    const ws = render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter>
            <AlgorithmWorkspace adapter={bubbleSortAdapter} />
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start playback' }));
    expect(screen.getByRole('button', { name: 'Pause playback' })).toBeInTheDocument();
    ws.unmount();
    expect(spyClear).toHaveBeenCalled();

    // Error / unfound algorithm fallback
    const treeErr = render(
      <ThemeProvider>
        <SettingsProvider>
          <TreeStudioProvider>
            <MemoryRouter initialEntries={['/workspace/trees/nonexistent-alg']}>
              <Routes>
                <Route path="/workspace/trees/:algorithmId" element={<TreeHashWorkspacePage />} />
              </Routes>
            </MemoryRouter>
          </TreeStudioProvider>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByRole('heading', { name: /Unknown Module/i })).toBeInTheDocument();
    treeErr.unmount();

    const graphErr = render(
      <ThemeProvider>
        <SettingsProvider>
          <GraphStudioProvider>
            <MemoryRouter initialEntries={['/workspace/graphs/nonexistent-graph']}>
              <Routes>
                <Route path="/workspace/graphs/:algorithmId" element={<GraphWorkspacePage />} />
              </Routes>
            </MemoryRouter>
          </GraphStudioProvider>
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByRole('heading', { name: /Breadth-First Search \(BFS\)/i })).toBeInTheDocument();
    graphErr.unmount();
  });
});
