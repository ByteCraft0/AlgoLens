import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import GraphWorkspacePage from '../pages/GraphWorkspacePage.jsx';
import { AlgorithmLibraryPage } from '../pages/AlgorithmLibraryPage.jsx';
import { setActiveAccountScope, updateTopicProgress } from '../services/storageService.js';

const mocks = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('../algorithms/graphs/adapter.js', () => ({
  createGraphAdapter: () => ({ loadSources: mocks.load }),
}));
vi.mock('../context/GraphStudioContext.jsx', () => ({ useGraphStudio: () => null }));
vi.mock('../components/workspace/WorkspaceShell.jsx', () => ({
  WorkspaceShell: ({ title, notice, switcher, canvasContent, playbackControls, inspectorPanels }) => (
    <div><h1>{title}</h1>{notice}{switcher}{canvasContent}{playbackControls}
      {inspectorPanels.map(panel => <section key={panel.id}>{panel.content}</section>)}
    </div>
  ),
}));
vi.mock('../components/visualizers/GraphStudioVisualizer.jsx', () => ({
  default: ({ onVertexClick }) => <button onClick={() => onVertexClick('A')}>Select vertex A</button>,
}));
vi.mock('../components/workspace/SourceCodePanel.jsx', () => ({
  SourceCodePanel: ({ codeMap }) => <output data-testid="graph-sources">{JSON.stringify(codeMap)}</output>,
}));
vi.mock('../components/hardware/LazyMemoryExecutionTab.jsx', () => ({ LazyMemoryExecutionTab: () => null }));
vi.mock('../components/controls/PlaybackControls.jsx', () => ({
  PlaybackControls: ({ currentStep, totalSteps, onGoToStep }) => <div>
    <output data-testid="graph-step">{currentStep}</output>
    <output data-testid="graph-total">{totalSteps}</output>
    <button onClick={() => onGoToStep(-10)}>Seek negative</button>
    <button onClick={() => onGoToStep(99999)}>Seek end</button>
  </div>,
}));
vi.mock('../components/ui/BookmarkButton.jsx', () => ({ BookmarkButton: () => null }));

function graph() { return render(<MemoryRouter><GraphWorkspacePage /></MemoryRouter>); }
function library(category = 'all') { return render(<MemoryRouter><AlgorithmLibraryPage initialCategory={category} /></MemoryRouter>); }
function click(name) { fireEvent.click(screen.getByRole('button', { name })); }
function change(label, value) { fireEvent.change(screen.getByLabelText(label), { target: { value } }); }

beforeEach(() => {
  localStorage.clear();
  setActiveAccountScope(null);
  vi.stubGlobal('IntersectionObserver', undefined);
  mocks.load.mockReset().mockResolvedValue({ c: 'graph source' });
});
afterEach(() => {
  cleanup();
  setActiveAccountScope(null);
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('Graph builder workflow', () => {
  it('keeps an unapplied edge list when changing endpoint selection', async () => {
    graph();
    await waitFor(() => expect(screen.getByTestId('graph-sources')).toHaveTextContent('graph source'));
    change('Graph edge list', 'A B 7');
    const endpoint = screen.getByLabelText('Edge start vertex');
    const alternate = [...endpoint.options].find(option => option.value !== endpoint.value);
    expect(alternate).toBeDefined();
    change('Edge start vertex', alternate.value);
    expect(screen.getByLabelText('Graph edge list')).toHaveValue('A B 7');
  });
  it('rejects blank weighted edges without changing the graph', async () => {
    graph();
    await waitFor(() => expect(screen.getByTestId('graph-sources')).toHaveTextContent('graph source'));
    const weighted = screen.getByRole('checkbox', { name: 'Weighted' });
    if (!weighted.checked) fireEvent.click(weighted);
    const before = screen.getByLabelText('Graph edge list').value;
    change('Edge weight', '');
    click(/^Add Edge /);
    expect(screen.getByText('Enter a finite edge weight.')).toBeInTheDocument();
    expect(screen.getByLabelText('Graph edge list')).toHaveValue(before);
    change('Edge weight', '3');
    click(/^Add Edge /);
    expect(screen.queryByText('Enter a finite edge weight.')).not.toBeInTheDocument();
  });
  it('clears selected vertices when a preset is loaded', async () => {
    graph();
    await waitFor(() => expect(screen.getByTestId('graph-sources')).toHaveTextContent('graph source'));
    click('Select vertex A');
    expect(screen.getByRole('button', { name: 'Remove Selected (A)' })).toBeInTheDocument();
    const preset = screen.getByLabelText('Load preset graph');
    const alternate = [...preset.options].find(option => option.value !== preset.value);
    expect(alternate).toBeDefined();
    change('Load preset graph', alternate.value);
    expect(screen.queryByRole('button', { name: 'Remove Selected (A)' })).not.toBeInTheDocument();
  });
  it('bounds seeking to valid frames', async () => {
    graph();
    await waitFor(() => expect(screen.getByTestId('graph-sources')).toHaveTextContent('graph source'));
    click('Seek negative');
    expect(screen.getByTestId('graph-step')).toHaveTextContent(/^0$/);
    const last = Math.max(0, Number(screen.getByTestId('graph-total').textContent) - 1);
    click('Seek end');
    expect(Number(screen.getByTestId('graph-step').textContent)).toBe(last);
  });
  it('reports rejected source loading without breaking builder controls', async () => {
    mocks.load.mockRejectedValueOnce(new Error('offline'));
    graph();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load graph source code.');
    expect(screen.getByLabelText('Graph edge list')).toBeEnabled();
  });
});

describe('Algorithm library workflow', () => {
  it('filters, clears an empty search and switches layout', () => {
    library();
    click(/^All Algorithms/);
    change('Filter algorithm library', 'zzzz-no-algorithm-zzzz');
    expect(screen.getByText('No matching algorithms found')).toBeInTheDocument();
    click('Reset All Filters');
    expect(screen.getByText(/Showing 184 of 184 algorithms/)).toBeInTheDocument();
    click('Compact list view');
    expect(screen.getByRole('button', { name: 'Compact list view' })).toHaveAttribute('aria-pressed', 'true');
    click('Grid view');
    expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('expands pagination and resets it after filtering', () => {
    library();
    click(/^All Algorithms/);
    click(/^Show More/);
    expect(screen.getByRole('button', { name: 'Show More (88 remaining)' })).toBeInTheDocument();
    click(/^Show All/);
    expect(screen.queryByRole('button', { name: /^Show More/ })).not.toBeInTheDocument();
    change('Filter algorithm library', 'bubble sort');
    change('Filter algorithm library', '');
    expect(screen.getByRole('button', { name: 'Show More (136 remaining)' })).toBeInTheDocument();
  });
  it('updates progress and isolates account changes without remounting', () => {
    setActiveAccountScope('library-a');
    library();
    change('Filter algorithm library', 'bubble sort');
    const card = () => screen.getByRole('heading', { name: 'Bubble Sort', exact: true }).closest('a');
    expect(within(card()).queryByText('Completed')).not.toBeInTheDocument();
    act(() => updateTopicProgress('bubble-sort', 'completed'));
    expect(within(card()).getByText('Completed')).toBeInTheDocument();
    act(() => setActiveAccountScope('library-b'));
    expect(within(card()).queryByText('Completed')).not.toBeInTheDocument();
    act(() => setActiveAccountScope('library-a'));
    expect(within(card()).getByText('Completed')).toBeInTheDocument();
  });
  it('clears category restrictions when the route returns to all hubs', () => {
    const view = library('sorting');
    expect(screen.getByRole('button', { name: /^All Algorithms/ })).toHaveAttribute('aria-pressed', 'true');
    view.rerender(<MemoryRouter><AlgorithmLibraryPage initialCategory="all" /></MemoryRouter>);
    expect(screen.getByRole('button', { name: /^Categories/ })).toHaveAttribute('aria-pressed', 'true');
    click(/^All Algorithms/);
    expect(screen.getByText('Showing 184 of 184 algorithms')).toBeInTheDocument();
  });
  it('disconnects obsolete pagination observers after switching layout', () => {
    const observers = [];
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback) { this.callback = callback; this.observe = vi.fn(); this.disconnect = vi.fn(); observers.push(this); }
    });
    library();
    click(/^All Algorithms/);
    const old = observers.at(-1);
    expect(old).toBeDefined();
    click('Compact list view');
    expect(old.disconnect).toHaveBeenCalledTimes(1);
    act(() => old.callback([{ isIntersecting: true }]));
    expect(screen.getByRole('button', { name: 'Show More (136 remaining)' })).toBeInTheDocument();
    act(() => observers.at(-1).callback([{ isIntersecting: true }]));
    expect(screen.getByRole('button', { name: 'Show More (88 remaining)' })).toBeInTheDocument();
  });
});
