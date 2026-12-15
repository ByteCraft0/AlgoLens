import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import CustomVisualizerPage from
  '../pages/labs/CustomVisualizerPage.jsx';

import {
  createExecutionController,
} from '../execution/executionController.js';

import {
  executeEducationalProgram,
} from '../codestudio/interpreter/interpreter.js';

import {
  VISUALIZATION_LIMITS,
} from '../intelligence/sourceVisualizer.js';

vi.mock(
  '../execution/executionController.js',
  () => ({
    createExecutionController: vi.fn(),
  })
);

let controller;

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function event(index, overrides = {}) {
  return {
    eventId: index,
    line: index + 1,
    eventType: 'assignment',
    scopeId: 'global',
    instruction: `Recorded instruction ${index}`,
    globals: { arr: [index, 2, 3] },
    locals: {},
    arrays: [],
    callStack: [],
    output: [`Output ${index}`],
    ...overrides,
  };
}

function trace(count = 3, overrides = {}) {
  return {
    ok: true,
    cancelled: false,
    events: Array.from(
      { length: count },
      (_, index) => event(index)
    ),
    ...overrides,
  };
}

beforeEach(() => {
  controller = {
    run: vi.fn().mockResolvedValue(trace()),
    cancel: vi.fn().mockReturnValue({
      confirmed: true,
    }),
    resetOnAccountChange: vi.fn(),
    dispose: vi.fn(),
  };

  createExecutionController.mockReturnValue(
    controller
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

function setup() {
  return render(
    <MemoryRouter>
      <CustomVisualizerPage />
    </MemoryRouter>
  );
}

function sourceEditor() {
  return screen.getByLabelText(
    'Custom Visualizer Source'
  );
}

function runButton() {
  return screen.getByRole('button', {
    name: 'Trace & Visualize',
  });
}

function start() {
  fireEvent.click(runButton());
}

async function complete() {
  await act(async () => {
    start();
  });
}

async function settle(gate, result = trace()) {
  await act(async () => {
    gate.resolve(result);
  });
}

function changeSource(source) {
  fireEvent.change(sourceEditor(), {
    target: { value: source },
  });
}

function cancel() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Cancel Visualization',
    })
  );
}

function scopeChange() {
  act(() => {
    window.dispatchEvent(
      new CustomEvent(
        'algolens:storage-updated',
        { detail: { area: 'scope' } }
      )
    );
  });
}

function expectFrame(index, total = 3) {
  expect(
    screen.getByText(
      new RegExp(
        `Frame ${index} / ${total}`
      )
    )
  ).toBeInTheDocument();
}

describe('Batch 16.4.4C54C - Execution ownership', () => {
  it('executes current source using the educational trace mode', async () => {
    setup();

    changeSource('console.log(42);');

    await complete();

    expect(controller.run)
      .toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          languageId: 'js-subset',
          entryFile: 'custom.js',
          sourceFiles: [{
            name: 'custom.js',
            content: 'console.log(42);',
          }],
        })
      );

    expectFrame(1);
  });

  it('blocks duplicate synchronous execution requests', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    setup();

    const button = runButton();

    act(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    });

    expect(controller.run)
      .toHaveBeenCalledTimes(1);

    await settle(gate);
  });

  it('disables the execution button while tracing', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    setup();
    start();

    expect(
      screen.getByRole('button', {
        name: 'Tracing...',
      })
    ).toBeDisabled();

    await settle(gate);

    expect(runButton()).toBeEnabled();
  });

  it('removes old frames when a new execution begins', async () => {
    setup();
    await complete();

    expectFrame(1);

    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    start();

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();

    await settle(gate);
    expectFrame(1);
  });

  it('invalidates completed visualization after source modification', async () => {
    setup();
    await complete();

    changeSource('console.log(99);');

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();

    expect(runButton()).toBeEnabled();
  });

  it('cancels active execution when source changes', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    setup();
    start();

    changeSource('console.log(99);');

    expect(controller.cancel)
      .toHaveBeenCalledTimes(1);

    await settle(gate);

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();
  });

  it('does not publish obsolete results after cancellation', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    setup();
    start();
    cancel();

    expect(controller.cancel)
      .toHaveBeenCalledTimes(1);

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/cancelled/i);

    await settle(gate);

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();
  });

  it('does not allow obsolete results to unlock a newer run', async () => {
    const oldGate = deferred();
    const newGate = deferred();

    controller.run
      .mockReturnValueOnce(oldGate.promise)
      .mockReturnValueOnce(newGate.promise);

    setup();
    start();
    cancel();
    start();

    await settle(oldGate, trace(7));

    expect(
      screen.getByRole('button', {
        name: 'Tracing...',
      })
    ).toBeDisabled();

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();

    await settle(newGate, trace(4));

    expectFrame(1, 4);
    expect(runButton()).toBeEnabled();
  });

  it('ignores obsolete execution rejections', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    setup();
    start();
    cancel();

    await act(async () => {
      gate.reject(
        new Error('Obsolete execution error')
      );
    });

    expect(
      screen.queryByText(
        'Obsolete execution error'
      )
    ).not.toBeInTheDocument();
  });

  it('reports current execution rejection and permits retry', async () => {
    controller.run.mockRejectedValueOnce(
      new Error('Current runtime failure')
    );

    setup();
    await complete();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        'Current runtime failure'
      );

    expect(runButton()).toBeEnabled();

    await complete();

    expectFrame(1);
  });

  it('blocks execution after unconfirmed cancellation', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    controller.cancel.mockReturnValueOnce({
      confirmed: false,
    });

    setup();
    start();
    cancel();

    expect(runButton()).toBeDisabled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        /termination could not be confirmed/i
      );

    await settle(gate);

    expect(runButton()).toBeDisabled();

    expect(controller.run)
      .toHaveBeenCalledTimes(1);
  });

  it('fails closed when cancellation throws', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    controller.cancel.mockImplementationOnce(
      () => {
        throw new Error('Cancellation failure');
      }
    );

    setup();
    start();
    cancel();

    expect(runButton()).toBeDisabled();

    await settle(gate);

    expect(runButton()).toBeDisabled();
  });

  it('does not clear a termination block through source editing', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    controller.cancel.mockReturnValueOnce({
      confirmed: false,
    });

    setup();
    start();
    cancel();

    changeSource('console.log(123);');

    expect(runButton()).toBeDisabled();

    await settle(gate);
  });
});

describe('Batch 16.4.4C54C - Account and component isolation', () => {
  it('clears completed traces and private source on account changes', async () => {
    setup();

    changeSource(
      'console.log("private account source");'
    );

    await complete();

    scopeChange();

    expect(sourceEditor().value)
      .not.toContain('private account source');

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();

    expect(controller.resetOnAccountChange)
      .toHaveBeenCalledTimes(1);
  });

  it('discards execution results settling after account changes', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    setup();
    start();

    scopeChange();

    expect(controller.cancel)
      .toHaveBeenCalledTimes(1);

    expect(controller.resetOnAccountChange)
      .toHaveBeenCalledTimes(1);

    await settle(gate);

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();
  });

  it('ignores unrelated storage updates', async () => {
    setup();
    await complete();

    act(() => {
      window.dispatchEvent(
        new CustomEvent(
          'algolens:storage-updated',
          { detail: { area: 'preferences' } }
        )
      );
    });

    expectFrame(1);

    expect(controller.resetOnAccountChange)
      .not.toHaveBeenCalled();
  });

  it('blocks execution when account reset throws', () => {
    controller.resetOnAccountChange
      .mockImplementationOnce(() => {
        throw new Error('Reset failure');
      });

    setup();
    scopeChange();

    expect(runButton()).toBeDisabled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        /termination could not be confirmed/i
      );
  });

  it('disposes its controller when the page unmounts', () => {
    const view = setup();

    view.unmount();

    expect(controller.dispose)
      .toHaveBeenCalledTimes(1);
  });

  it('does not publish results after page unmount', async () => {
    const gate = deferred();

    controller.run.mockReturnValueOnce(
      gate.promise
    );

    const view = setup();

    start();
    view.unmount();

    await settle(gate);

    expect(controller.dispose)
      .toHaveBeenCalledTimes(1);

    expect(controller.run)
      .toHaveBeenCalledTimes(1);
  });
});

describe('Batch 16.4.4C54C - Playback lifecycle', () => {
  it('supports bounded manual navigation', async () => {
    setup();
    await complete();

    expect(
      screen.getByRole('button', {
        name: 'Previous Frame',
      })
    ).toBeDisabled();

    const next = screen.getByRole('button', {
      name: 'Next Frame',
    });

    fireEvent.click(next);
    expectFrame(2);

    fireEvent.click(next);
    expectFrame(3);

    expect(next).toBeDisabled();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Previous Frame',
      })
    );

    expectFrame(2);
  });

  it('supports timeline scrubbing', async () => {
    setup();
    await complete();

    fireEvent.change(
      screen.getByLabelText(
        'Visualization Timeline'
      ),
      { target: { value: '2' } }
    );

    expectFrame(3);
  });

  it('resets visualization to the first frame', async () => {
    setup();
    await complete();

    fireEvent.change(
      screen.getByLabelText(
        'Visualization Timeline'
      ),
      { target: { value: '2' } }
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reset Visualization',
      })
    );

    expectFrame(1);
  });

  it('advances playback and stops at the final frame', async () => {
    vi.useFakeTimers();

    setup();
    await complete();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Play',
        exact: true,
      })
    );

    act(() => {
      vi.advanceTimersByTime(350);
    });

    expectFrame(2);

    act(() => {
      vi.advanceTimersByTime(350);
    });

    expectFrame(3);

    expect(
      screen.getByRole('button', {
        name: 'Play',
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it('pauses without advancing another frame', async () => {
    vi.useFakeTimers();

    setup();
    await complete();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Play',
        exact: true,
      })
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Pause',
        exact: true,
      })
    );

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expectFrame(1);
  });

  it('stops playback when source is modified', async () => {
    vi.useFakeTimers();

    setup();
    await complete();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Play',
        exact: true,
      })
    );

    changeSource('console.log(7);');

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();
  });

  it('disables playback for a single frame', async () => {
    controller.run.mockResolvedValueOnce(
      trace(1)
    );

    setup();
    await complete();

    expectFrame(1, 1);

    expect(
      screen.getByRole('button', {
        name: 'Play',
        exact: true,
      })
    ).toBeDisabled();
  });
});

describe('Batch 16.4.4C54C - Trace presentation', () => {
  it('discloses truncated execution visualization', async () => {
    controller.run.mockResolvedValueOnce(
      trace(
        VISUALIZATION_LIMITS.MAX_FRAMES + 1
      )
    );

    setup();
    await complete();

    expect(
      screen.getByText(
        /Partial visualization: displaying/
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /visualization frame limit was reached/
      )
    ).toBeInTheDocument();
  });

  it('discloses omitted malformed trace events', async () => {
    controller.run.mockResolvedValueOnce({
      ok: true,
      events: [
        event(0),
        null,
        event(2),
      ],
    });

    setup();
    await complete();

    expect(
      screen.getByText(
        /1 invalid trace events were omitted/
      )
    ).toBeInTheDocument();

    expectFrame(1, 2);
  });

  it('identifies partial traces from unsuccessful execution', async () => {
    controller.run.mockResolvedValueOnce(
      trace(2, {
        ok: false,
        error: 'Runtime error',
      })
    );

    setup();
    await complete();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Runtime error');

    expect(
      screen.getByText(
        /Partial execution trace/
      )
    ).toBeInTheDocument();

    expectFrame(1, 2);
  });

  it('handles an invalid controller response', async () => {
    controller.run.mockResolvedValueOnce(
      null
    );

    setup();
    await complete();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        /invalid response/i
      );

    expect(runButton()).toBeEnabled();
  });

  it('does not display fabricated frames for cancelled results', async () => {
    controller.run.mockResolvedValueOnce(
      trace(3, {
        ok: false,
        cancelled: true,
      })
    );

    setup();
    await complete();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/cancelled/i);

    expect(
      screen.queryByLabelText(
        'Visualization Timeline'
      )
    ).not.toBeInTheDocument();
  });

  it('renders real interpreter arrays and console output', async () => {
    controller.run.mockImplementationOnce(
      params => Promise.resolve(
        executeEducationalProgram({
          source: params.sourceFiles[0].content,
        })
      )
    );

    setup();

    changeSource(`
      let arr = [3, 1, 2];
      arr[0] = 9;
      console.log(42);
    `);

    await complete();

    const timeline = screen.getByLabelText(
      'Visualization Timeline'
    );

    fireEvent.change(timeline, {
      target: { value: timeline.max },
    });

    expect(screen.getByText('arr', {
      exact: true,
    })).toBeInTheDocument();

    expect(screen.getByText('42', {
      exact: true,
    })).toBeInTheDocument();
  });
});