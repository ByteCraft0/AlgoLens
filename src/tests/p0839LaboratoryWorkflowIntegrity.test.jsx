import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AutocompleteLabPage from '../pages/labs/AutocompleteLabPage.jsx';
import CrossLanguageBenchmarkPage from '../pages/labs/CrossLanguageBenchmarkPage.jsx';

const mocks = vi.hoisted(() => ({
  run: vi.fn(),
  cancel: vi.fn(),
  dispose: vi.fn(),
  analytics: vi.fn(),
  save: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('../execution/executionController.js', () => ({
  createExecutionController: () => ({
    cancel: mocks.cancel,
    dispose: mocks.dispose,
    getRuntimeManager: () => ({
      subscribe: () => () => {},
      refreshAll: async () => {},
    }),
  }),
}));
vi.mock('../execution/languageCapabilities.js', () => ({
  getLanguageCapabilities: () => ({}),
}));
vi.mock('../benchmark/benchmarkCatalog.js', () => {
  const algorithm = {
    id: 'test-sort', name: 'Test Sort',
    theoreticalComplexity: 'O(n log n)', safeSizes: [10, 20, 30],
  };
  return {
    BENCHMARK_ALGORITHMS: [algorithm],
    getBenchmarkAlgorithmById: () => algorithm,
  };
});
vi.mock('../benchmark/benchmarkEngine.js', () => ({
  runCrossLanguageBenchmark: mocks.run,
}));
vi.mock('../benchmark/benchmarkHistory.js', () => ({
  listBenchmarkHistory: () => [],
  saveBenchmarkResult: mocks.save,
  deleteBenchmarkHistoryItem: mocks.remove,
  exportBenchmarkCsv: () => '',
  exportBenchmarkJson: () => '',
}));
vi.mock('../analytics/analyticsStorage.js', () => ({
  ANALYTICS_EVENT_TYPES: { BENCHMARK_COMPLETED: 'benchmark-completed' },
  recordAnalyticsEvent: mocks.analytics,
}));
vi.mock('../components/systems/SystemsLabShell.jsx', () => ({
  SystemsLabShell: ({ children, onReset }) => (
    <div><button onClick={onReset}>Reset dictionary</button>{children}</div>
  ),
}));
vi.mock('../components/controls/PlaybackControls.jsx', () => ({
  PlaybackControls: props => (
    <div>
      <output data-testid="step">{props.currentStep}</output>
      <output data-testid="total">{props.totalSteps}</output>
      <output data-testid="playing">{String(props.isPlaying)}</output>
      <button onClick={props.onTogglePlay}>Toggle playback</button>
      <button onClick={() => props.onSpeedChange(2)}>Double speed</button>
      <button onClick={() => props.onGoToStep(999999)}>Seek end</button>
      <button onClick={props.onPrevStep}>Previous frame</button>
    </div>
  ),
}));

function click(name) {
  fireEvent.click(screen.getByRole('button', { name }));
}
function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function gate() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
function result(size = 500, name = 'Test Sort') {
  return {
    id: `result-${size}`, algorithmId: 'test-sort', algorithmName: name,
    label: name, timestamp: '2026-01-01T00:00:00Z',
    dataset: { size, distribution: 'random', seed: 42 },
    theoreticalComplexity: 'O(n log n)', warmupRuns: 1, measuredRuns: 3,
    results: [
      { languageId: 'js-subset', correctness: 'passed', status: 'ok',
        compileStats: { mean: 3 }, totalStats: { mean: 5 },
        execStats: { mean: 2, median: 2, min: 1, max: 3, stdDev: 1 } },
      { languageId: 'python', correctness: 'skipped', status: 'unavailable',
        error: 'Runtime unavailable' },
    ],
  };
}
function mountBenchmark() {
  return render(<MemoryRouter><CrossLanguageBenchmarkPage /></MemoryRouter>);
}
async function settle(g, value) {
  await act(async () => { g.resolve(value); await g.promise; });
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cancel.mockResolvedValue({ confirmed: true });
  mocks.run.mockImplementation(async options => result(options.size));
  mocks.save.mockImplementation(item => [item]);
  mocks.remove.mockReturnValue([]);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Benchmark operation lifecycle and workflows', () => {
  it('locks configuration, rejects duplicate starts and records only the completed run', async () => {
    const g = gate();
    mocks.run.mockReturnValueOnce(g.promise);
    mountBenchmark();
    const run = screen.getByRole('button', { name: 'Run Benchmark' });
    act(() => {
      run.click();
      run.click();
    });

    expect(mocks.run).toHaveBeenCalledTimes(1);
    expect(mocks.cancel).not.toHaveBeenCalled();

    expect(
      screen.getByRole('button', {
        name: 'Cancel Benchmark',
      })
    ).toBeEnabled();
    expect(screen.getByLabelText('Input Size (max 5,000)')).toBeDisabled();
    expect(mocks.analytics).not.toHaveBeenCalled();
    await settle(g, result());
    expect(screen.getByRole('heading', { name: /Test Sort — n=500/ })).toBeInTheDocument();
    expect(mocks.analytics).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Input Size (max 5,000)')).toBeEnabled();
  });

  it('keeps cancelled operations locked until settlement and ignores late progress and results', async () => {
    const g = gate();
    mocks.run.mockReturnValueOnce(g.promise);
    mountBenchmark();
    click('Run Benchmark');
    const request = mocks.run.mock.calls[0][0];
    click('Cancel Benchmark');
    expect(request.isCancelled()).toBe(true);
    expect(screen.getByRole('button', { name: /Cancelling Benchmark/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Run Benchmark' })).not.toBeInTheDocument();
    act(() => request.onProgress({ languageId: 'OBSOLETE', phase: 'run', iteration: 1, totalIterations: 1 }));
    expect(screen.queryByText('OBSOLETE')).not.toBeInTheDocument();
    await settle(g, result(500, 'Obsolete'));
    expect(screen.queryByRole('heading', { name: /Obsolete/ })).not.toBeInTheDocument();
    expect(mocks.analytics).not.toHaveBeenCalled();
    click('Run Benchmark');
    expect(await screen.findByRole('heading', { name: /Test Sort — n=500/ })).toBeInTheDocument();
  });

  it('reports engine rejection and permits a new run', async () => {
    mocks.run.mockRejectedValueOnce(new Error('engine failed'));
    mountBenchmark();
    click('Run Benchmark');
    expect(await screen.findByRole('alert')).toHaveTextContent('Benchmark failed');
    expect(mocks.analytics).not.toHaveBeenCalled();
    click('Run Benchmark');
    expect(await screen.findByRole('heading', { name: /Test Sort — n=500/ })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('rejects invalid settings before dispatch', () => {
    mountBenchmark();
    change('Input Size (max 5,000)', '5001');
    click('Run Benchmark');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter valid benchmark settings');
    expect(mocks.run).not.toHaveBeenCalled();
  });

  it('stops scaling after cancellation and does not publish the pending size', async () => {
    const g = gate();
    mocks.run.mockResolvedValueOnce(result(10)).mockReturnValueOnce(g.promise);
    mountBenchmark();
    click('Scaling Experiment');
    await waitFor(() => expect(mocks.run).toHaveBeenCalledTimes(2));
    click('Cancel Benchmark');
    await settle(g, result(20));
    expect(mocks.run).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('heading', { name: /Test Sort — n=10/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /n=20/ })).not.toBeInTheDocument();
  });

  it('preserves scaling result columns after configuration changes', async () => {
    mountBenchmark();
    click('Scaling Experiment');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Run Benchmark' })).toBeEnabled());
    expect(mocks.run.mock.calls.map(([o]) => o.size)).toEqual([10, 20, 30]);
    click(/python.*Install Req/);
    expect(screen.getByRole('columnheader', { name: 'python (exec mean ms)' })).toBeInTheDocument();
  });

  it('switches measured metrics and saves and deletes a completed result', async () => {
    mountBenchmark();
    click('Run Benchmark');
    const chart = await screen.findByRole('region', { name: 'Benchmark Duration Comparison Chart' });
    expect(chart).toHaveTextContent('2 ms');
    change('Chart Metric', 'compileMean');
    expect(chart).toHaveTextContent('3 ms');
    change('Chart Metric', 'totalMean');
    expect(chart).toHaveTextContent('5 ms');
    click('Save');
    expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({ id: 'result-500' }));
    expect(screen.getByText('Saved Benchmark History (1)')).toBeInTheDocument();
    click('Delete Test Sort');
    expect(mocks.remove).toHaveBeenCalledWith('result-500');
    expect(screen.getByText('Saved Benchmark History (0)')).toBeInTheDocument();
  });

  it('invalidates a pending benchmark on unmount', async () => {
    const g = gate();
    mocks.run.mockReturnValueOnce(g.promise);
    const view = mountBenchmark();
    click('Run Benchmark');
    const request = mocks.run.mock.calls[0][0];
    view.unmount();
    expect(request.isCancelled()).toBe(true);
    expect(mocks.dispose).toHaveBeenCalledTimes(1);
    await settle(g, result());
    expect(mocks.analytics).not.toHaveBeenCalled();
  });

  it('handles a rejected cancellation without unlocking a pending operation', async () => {
    const g = gate();
    mocks.run.mockReturnValueOnce(g.promise);
    mocks.cancel.mockRejectedValueOnce(new Error('cancel failed'));
    mountBenchmark();
    click('Run Benchmark');
    click('Cancel Benchmark');
    expect(await screen.findByRole('alert')).toHaveTextContent('Cancellation could not be confirmed');
    expect(screen.queryByRole('button', { name: 'Run Benchmark' })).not.toBeInTheDocument();
    await settle(g, result());
    expect(screen.getByRole('button', { name: 'Run Benchmark' })).toBeEnabled();
    expect(mocks.analytics).not.toHaveBeenCalled();
  });
});

function loadWords(words) {
  click('Import Text');
  fireEvent.change(screen.getByPlaceholderText('Paste space or comma-separated words...'), { target: { value: words } });
  click('Load Dictionary');
}
function advance(ms) { act(() => vi.advanceTimersByTime(ms)); }
function step() { return Number(screen.getByTestId('step').textContent); }

describe('Autocomplete dictionary and playback lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render(<AutocompleteLabPage />);
    loadWords('alpha alpine alphabet beta alpha');
    change('Live Prefix Search', 'alph');
  });

  it('advances continuously, pauses, and responds to speed changes', () => {
    expect(Number(screen.getByTestId('total').textContent)).toBeGreaterThan(2);
    click('Toggle playback');
    advance(600);
    expect(step()).toBe(1);
    click('Double speed');
    advance(299);
    expect(step()).toBe(1);
    advance(1);
    expect(step()).toBe(2);
    click('Toggle playback');
    advance(3000);
    expect(step()).toBe(2);
  });

  it('resets playback when prefix or dictionary changes', () => {
    click('Toggle playback');
    advance(600);
    change('Live Prefix Search', 'a');
    expect(step()).toBe(0);
    expect(screen.getByTestId('playing')).toHaveTextContent('false');
    advance(1200);
    expect(step()).toBe(0);
    click('Toggle playback');
    change('Insert word into trie', 'algebra');
    click('Add');
    expect(screen.getByRole('button', { name: 'Delete algebra' })).toBeInTheDocument();
    expect(screen.getByTestId('playing')).toHaveTextContent('false');
    expect(step()).toBe(0);
  });

  it('ranks duplicates, supports deletion and handles a missing prefix', () => {
    expect(screen.getByText('freq 2')).toBeInTheDocument();
    click('Delete alpha');
    expect(screen.queryByRole('button', { name: 'Delete alpha' })).not.toBeInTheDocument();
    change('Live Prefix Search', 'zzzz');
    expect(screen.getByText(/No words match prefix/)).toBeInTheDocument();
  });

  it('rejects empty imports and insertion, then recovers', () => {
    click('Add');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid word');
    click('Import Text');
    click('Load Dictionary');
    expect(screen.getByRole('alert')).toHaveTextContent('No valid normalized words');
    fireEvent.change(screen.getByPlaceholderText('Paste space or comma-separated words...'), { target: { value: 'cat dog' } });
    click('Load Dictionary');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete cat' })).toBeInTheDocument();
  });

  it('enforces the dictionary capacity for individual insertions', () => {
    loadWords(Array(200).fill('alpha').join(' '));
    change('Insert word into trie', 'beta');
    click('Add');
    expect(screen.getByRole('alert')).toHaveTextContent('Dictionary capacity reached');
    expect(screen.queryByRole('button', { name: 'Delete beta' })).not.toBeInTheDocument();
    click('Delete alpha');
    click('Add');
    expect(screen.getByRole('button', { name: 'Delete beta' })).toBeInTheDocument();
  });
});
