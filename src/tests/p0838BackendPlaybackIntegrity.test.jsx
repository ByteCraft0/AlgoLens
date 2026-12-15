import {
  describe, it, expect, vi,
  beforeEach, afterEach,
} from 'vitest';

import {
  render, screen, fireEvent,
  act, waitFor, cleanup,
} from '@testing-library/react';

import PathfindingLabPage from '../pages/labs/PathfindingLabPage.jsx';

import {
  ExecutionBackendControl,
  computePilotJsReference,
} from '../components/workspace/ExecutionBackendControl.jsx';

const mocks = vi.hoisted(() => ({
  execute: vi.fn(),
}));

vi.mock('../context/SettingsContext.jsx', () => ({
  useOptionalSettings: () => null,
}));

vi.mock('../algorithms/wasm/executionBridge.js', () => ({
  executeWithWasmPilot: mocks.execute,
}));

vi.mock('../components/systems/SystemsLabShell.jsx', () => ({
  SystemsLabShell: ({ children, onReset }) => (
    <div>
      <button onClick={onReset}>Reset graph</button>
      {children}
    </div>
  ),
}));

// Isolate the controls presentation boundary while keeping
// the real graph, route planner and playback lifecycle.
vi.mock('../components/controls/PlaybackControls.jsx', () => ({
  PlaybackControls: props => (
    <div>
      <output data-testid="step">{props.currentStep}</output>
      <output data-testid="total">{props.totalSteps}</output>
      <output data-testid="speed">{props.speed}</output>
      <output data-testid="playing">
        {String(props.isPlaying)}
      </output>

      <button onClick={props.onTogglePlay}>
        Toggle playback
      </button>

      <button onClick={() => props.onSpeedChange(2)}>
        Double speed
      </button>

      <button onClick={props.onNextStep}>
        Next frame
      </button>

      <button onClick={() => props.onGoToStep(-5)}>
        Seek before start
      </button>

      <button onClick={() => props.onGoToStep(999999)}>
        Seek beyond end
      </button>
    </div>
  ),
}));

function click(name) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function step() {
  return Number(screen.getByTestId('step').textContent);
}

function total() {
  return Number(screen.getByTestId('total').textContent);
}

function playing() {
  return screen.getByTestId('playing').textContent === 'true';
}

function advance(ms) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function result(array, backendUsed = 'wasm') {
  return {
    backendUsed,
    fallbackUsed: false,
    statusLabel: backendUsed === 'wasm'
      ? 'Executed using WebAssembly'
      : 'Executed using JavaScript',
    nativeResult: { array },
    timing: { nativeMs: 12 },
    error: null,
  };
}

beforeEach(() => {
  mocks.execute.mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Pathfinding playback lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render(<PathfindingLabPage />);
    expect(total()).toBeGreaterThan(1);
  });

  it('plays continuously and pauses without further advancement', () => {
    click('Toggle playback');

    expect(playing()).toBe(true);

    advance(600);
    expect(step()).toBe(1);

    advance(600);
    expect(step()).toBe(2);

    click('Toggle playback');

    expect(playing()).toBe(false);

    advance(3000);
    expect(step()).toBe(2);
  });

  it('updates the playback interval when speed changes', () => {
    click('Toggle playback');
    click('Double speed');

    expect(screen.getByTestId('speed')).toHaveTextContent('2');

    advance(299);
    expect(step()).toBe(0);

    advance(1);
    expect(step()).toBe(1);
  });

  it('stops at completion and supports replay', () => {
    click('Toggle playback');

    const last = total() - 1;

    for (let i = 0; i < last; i += 1) {
      advance(600);
    }

    expect(step()).toBe(last);
    expect(playing()).toBe(false);

    advance(3000);
    expect(step()).toBe(last);

    click('Toggle playback');

    expect(step()).toBe(0);
    expect(playing()).toBe(true);
  });

  it('invalidates playback after graph or algorithm changes', () => {
    click('Toggle playback');
    advance(600);

    click('Dijkstra');

    expect(step()).toBe(0);
    expect(playing()).toBe(false);

    advance(1200);
    expect(step()).toBe(0);

    click('Toggle playback');

    fireEvent.click(
      screen.getAllByRole('button', {
        name: /^Grid cell \d+,\d+( Obstacle)?$/,
      })[0]
    );

    expect(step()).toBe(0);
    expect(playing()).toBe(false);

    advance(1200);
    expect(step()).toBe(0);

    click('Reset graph');

    expect(step()).toBe(0);
    expect(playing()).toBe(false);
  });

  it('bounds manual seeking and stops automatic playback', () => {
    click('Toggle playback');
    click('Seek beyond end');

    expect(step()).toBe(total() - 1);
    expect(playing()).toBe(false);

    click('Seek before start');

    expect(step()).toBe(0);

    click('Next frame');

    expect(step()).toBe(1);
  });
});

describe('Execution backend result ownership', () => {
  it('hides old results and timing while new input is pending', async () => {
    const gate = deferred();

    mocks.execute
      .mockResolvedValueOnce(result([1, 3]))
      .mockReturnValueOnce(gate.promise);

    const view = render(
      <ExecutionBackendControl
        algorithmId="bubble-sort"
        input={{ array: [3, 1] }}
      />
    );

    expect(await screen.findByTestId(
      'execution-native-result',
      {},
      { timeout: 5000 }
    )).toHaveTextContent('[1, 3]');

    expect(screen.getByText('WASM compute: 12 ms'))
      .toBeInTheDocument();

    view.rerender(
      <ExecutionBackendControl
        algorithmId="bubble-sort"
        input={{ array: [8, 2] }}
      />
    );

    expect(screen.queryByTestId('execution-native-result'))
      .not.toBeInTheDocument();

    expect(screen.queryByText('WASM compute: 12 ms'))
      .not.toBeInTheDocument();

    await waitFor(() => {
      expect(mocks.execute).toHaveBeenCalledTimes(2);
    }, { timeout: 5000 });

    await act(async () => {
      gate.resolve(result([2, 8]));
      await gate.promise;
    });

    expect(screen.getByTestId('execution-native-result'))
      .toHaveTextContent('[2, 8]');
  });

  it('rejects obsolete execution completion after switching mode', async () => {
    const old = deferred();
    const current = deferred();

    mocks.execute
      .mockReturnValueOnce(old.promise)
      .mockReturnValueOnce(current.promise);

    render(
      <ExecutionBackendControl
        algorithmId="bubble-sort"
        input={{ array: [3, 1] }}
      />
    );

    await waitFor(() => {
      expect(mocks.execute).toHaveBeenCalledTimes(1);
    }, { timeout: 5000 });

    fireEvent.click(screen.getByTestId('exec-mode-javascript'));

    await waitFor(() => {
      expect(mocks.execute).toHaveBeenCalledTimes(2);
    }, { timeout: 5000 });

    await act(async () => {
      current.resolve(result([1, 3], 'javascript'));
      await current.promise;
    });

    await act(async () => {
      old.resolve(result([99, 100]));
      await old.promise;
    });

    expect(screen.getByTestId('execution-native-result'))
      .toHaveTextContent('[1, 3]');

    expect(screen.getByTestId('execution-backend-status'))
      .toHaveTextContent('Executed using JavaScript');
  });

  it('reports explicit WASM failure and uses the JS reference', async () => {
    mocks.execute
      .mockResolvedValueOnce(result([1, 3]))
      .mockRejectedValueOnce(new Error('Synthetic WASM failure'));

    render(
      <ExecutionBackendControl
        algorithmId="bubble-sort"
        input={{ array: [3, 1] }}
      />
    );

    await screen.findByTestId(
      'execution-native-result',
      {},
      { timeout: 5000 }
    );

    fireEvent.click(screen.getByTestId('exec-mode-wasm'));

    await waitFor(() => {
      expect(screen.getByTestId('execution-backend-status'))
        .toHaveTextContent('WebAssembly unavailable');

      expect(screen.getByTestId('execution-native-result'))
        .toHaveTextContent('[1, 3]');
    }, { timeout: 5000 });
  });

  it('rejects fractional, nonfinite and out-of-range window sizes', () => {
    for (const k of [0, -1, 1.5, NaN, Infinity, 4]) {
      const input = { array: [1, 2, 3], k };

      expect(computePilotJsReference(
        'maximum-sum-subarray-k', input
      )).toEqual({
        found: false,
        start: 0,
        end: 0,
        sum: 0,
      });

      expect(computePilotJsReference(
        'sliding-window-maximum', input
      )).toEqual({
        found: false,
        items: [],
      });
    }

    expect(computePilotJsReference(
      'maximum-sum-subarray-k',
      { array: [1, 2, 3], k: 2 }
    )).toEqual({
      found: true,
      start: 1,
      end: 3,
      sum: 5,
    });
  });
});