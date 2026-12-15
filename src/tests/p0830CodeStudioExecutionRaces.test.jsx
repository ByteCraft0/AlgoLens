import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
  cleanup,
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { CodeStudioPage } from '../pages/CodeStudioPage.jsx';

import {
  createExecutionController,
} from '../execution/executionController.js';

import {
  EXECUTION_STATUS,
} from '../execution/executionContract.js';

import {
  sharedAdaptiveLoadingStore,
} from '../loading/adaptiveLoadingEngine.js';

import {
  setActiveAccountScope,
} from '../services/storageService.js';

import {
  clearAllProjects,
} from '../codestudio/projectStorage.js';

import {
  clearAllCodeDrafts,
} from '../codestudio/draftStorage.js';

import {
  clearAllVersionHistory,
} from '../codestudio/versionHistory.js';

vi.mock(
  '../execution/executionController.js',
  async importOriginal => {
    const actual = await importOriginal();

    return {
      ...actual,
      createExecutionController: vi.fn(
        actual.createExecutionController
      ),
    };
  }
);

const actualModule = await vi.importActual(
  '../execution/executionController.js'
);

let controller;
let runMock;
let submitMock;
let cancelMock;
let resetMock;
let disposeMock;

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function completed(output = '42') {
  return {
    ok: true,
    cancelled: false,
    status: EXECUTION_STATUS.COMPLETED,
    stdout: output,
    output: [output],
    executionDurationMs: 1,
    events: [{
      line: 1,
      output: [output],
      locals: {},
      globals: {},
      callStack: [],
    }],
  };
}

function cancelledReport() {
  return {
    supported: true,
    cancelled: true,
    allPassed: false,
    passedCount: 0,
    totalCount: 1,
    results: [],
    message: 'Submission cancelled.',
  };
}

function passingReport(name = 'Current Test') {
  return {
    supported: true,
    cancelled: false,
    allPassed: true,
    passedCount: 1,
    totalCount: 1,
    results: [{
      id: 'synthetic-case',
      name,
      passed: true,
      expectedOutput: '42',
      actualOutput: '42',
    }],
  };
}

async function renderStudio() {
  const view = render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>
          <CodeStudioPage />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );

  await screen.findByLabelText('Code Editor Fallback');

  await waitFor(() => {
    expect(controller).toBeDefined();
  });

  return view;
}

function clickRun() {
  fireEvent.click(
    screen.getByTitle('Run Program (Ctrl+Enter)')
  );
}

function clickStop() {
  fireEvent.click(
    screen.getByRole('button', { name: /^Stop$/i })
  );
}

function runShortcut() {
  fireEvent.keyDown(window, {
    key: 'Enter',
    ctrlKey: true,
  });
}

async function finish(gate, result) {
  await act(async () => {
    gate.resolve(result);
    await gate.promise;
  });
}

async function reject(gate, error) {
  await act(async () => {
    gate.reject(error);
    await gate.promise.catch(() => {});
  });
}

function openTests() {
  fireEvent.click(
    screen.getByRole('tab', { name: /^Tests/ })
  );
}

function addCase(name = 'Race Test') {
  openTests();

  fireEvent.click(
    screen.getByRole('button', { name: 'Add Test' })
  );

  fireEvent.change(
    screen.getByLabelText('Test Name'),
    { target: { value: name } }
  );

  fireEvent.change(
    screen.getByLabelText('Expected Output'),
    { target: { value: '42' } }
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Done' })
  );
}

function runSelected() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Run Selected (1)',
    })
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();

  setActiveAccountScope('p0830-execution-races');

  clearAllProjects();
  clearAllCodeDrafts();
  clearAllVersionHistory();

  controller = undefined;

  runMock = vi.fn().mockResolvedValue(completed());
  submitMock = vi.fn().mockResolvedValue(passingReport());

  cancelMock = vi.fn(() => ({
    confirmed: true,
    mode: 'mock-terminated',
  }));

  resetMock = vi.fn();

  createExecutionController.mockImplementation(options => {
    const real = actualModule.createExecutionController(options);

    disposeMock = vi.fn(() => real.dispose());

    controller = {
      ...real,
      run: runMock,
      submit: submitMock,
      cancel: cancelMock,
      resetOnAccountChange: resetMock,
      dispose: disposeMock,
    };

    return controller;
  });
});

afterEach(() => {
  cleanup();

  setActiveAccountScope(null);

  sharedAdaptiveLoadingStore.clearByCategory(
    'studio-execution'
  );

  vi.restoreAllMocks();
  createExecutionController.mockClear();
});

describe('Batch 16.4.2F - Page execution ownership', () => {
  it('prevents two synchronous keyboard execution requests', async () => {
    const gate = deferred();

    runMock.mockReturnValueOnce(gate.promise);

    await renderStudio();

    act(() => {
      runShortcut();
      runShortcut();
    });

    expect(runMock).toHaveBeenCalledTimes(1);

    await finish(gate, completed('single-run-result'));

    expect(screen.getByText('single-run-result'))
      .toBeInTheDocument();
  });

  it('discards an old result after cancellation and replacement', async () => {
    const first = deferred();
    const second = deferred();

    runMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    await renderStudio();

    clickRun();
    clickStop();

    expect(cancelMock).toHaveBeenCalledTimes(1);

    clickRun();

    expect(runMock).toHaveBeenCalledTimes(2);

    await finish(first, completed('obsolete-output'));

    expect(screen.queryByText('obsolete-output'))
      .not.toBeInTheDocument();

    expect(screen.getByRole('button', {
      name: /^Stop$/i,
    })).toBeInTheDocument();

    await finish(second, completed('current-output'));

    expect(screen.getByText('current-output'))
      .toBeInTheDocument();
  });

  it('discards obsolete execution rejection', async () => {
    const first = deferred();
    const second = deferred();

    runMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    await renderStudio();

    clickRun();
    clickStop();
    clickRun();

    await reject(
      first,
      new Error('obsolete-synthetic-error')
    );

    expect(screen.queryByText(/obsolete-synthetic-error/))
      .not.toBeInTheDocument();

    await finish(second, completed('valid-new-output'));

    expect(screen.getByText('valid-new-output'))
      .toBeInTheDocument();
  });

  it('allows another execution after normal completion', async () => {
    runMock
      .mockResolvedValueOnce(completed('first-result'))
      .mockResolvedValueOnce(completed('second-result'));

    await renderStudio();

    await act(async () => {
      clickRun();
    });

    expect(screen.getByText('first-result'))
      .toBeInTheDocument();

    await act(async () => {
      clickRun();
    });

    expect(runMock).toHaveBeenCalledTimes(2);

    expect(screen.getByText('second-result'))
      .toBeInTheDocument();
  });

  it('reports an unsuccessful result without an explicit error', async () => {
    runMock.mockResolvedValueOnce({
      ok: false,
      cancelled: false,
      status: EXECUTION_STATUS.FAILED,
      events: [],
      stdout: '',
    });

    await renderStudio();

    await act(async () => {
      clickRun();
    });

    expect(screen.getByText(/Execution failed\./))
      .toBeInTheDocument();
  });
});

describe('Batch 16.4.2F - Custom batch ownership', () => {
  it('discards an obsolete custom test report without unlocking a newer batch', async () => {
    const first = deferred();
    const second = deferred();

    submitMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    await renderStudio();

    addCase();
    runSelected();

    fireEvent.click(
      screen.getByRole('button', { name: 'Cancel Batch' })
    );

    runSelected();

    expect(submitMock).toHaveBeenCalledTimes(2);

    await finish(
      first,
      passingReport('Obsolete Batch')
    );

    expect(screen.queryByText('PASS: Obsolete Batch'))
      .not.toBeInTheDocument();

    expect(screen.getByRole('button', {
      name: 'Cancel Batch',
    })).toBeInTheDocument();

    await finish(
      second,
      passingReport('Current Batch')
    );

    expect(screen.getByText('PASS: Current Batch'))
      .toBeInTheDocument();
  });

  it('blocks normal execution while custom tests are active', async () => {
    const gate = deferred();

    submitMock.mockReturnValueOnce(gate.promise);

    await renderStudio();

    addCase();
    runSelected();

    act(() => {
      runShortcut();
      runShortcut();
    });

    expect(runMock).not.toHaveBeenCalled();
    expect(submitMock).toHaveBeenCalledTimes(1);

    await finish(gate, passingReport('Finished Batch'));

    expect(screen.getByText('PASS: Finished Batch'))
      .toBeInTheDocument();
  });

  it('handles active custom submission rejection and permits retry', async () => {
    submitMock
      .mockRejectedValueOnce(
        new Error('synthetic-custom-batch-failure')
      )
      .mockResolvedValueOnce(
        passingReport('Successful Retry')
      );

    await renderStudio();

    addCase();

    await act(async () => {
      runSelected();
    });

    expect(
      screen.getByText(/synthetic-custom-batch-failure/)
    ).toBeInTheDocument();

    openTests();

    await act(async () => {
      runSelected();
    });

    expect(screen.getByText('PASS: Successful Retry'))
      .toBeInTheDocument();
  });
});

describe('Batch 16.4.2F - Context isolation', () => {
  it('discards execution results after account scope changes', async () => {
    const gate = deferred();

    runMock.mockReturnValueOnce(gate.promise);

    await renderStudio();

    clickRun();

    act(() => {
      setActiveAccountScope('p0830-other-account');
    });

    expect(resetMock).toHaveBeenCalled();

    await finish(
      gate,
      completed('obsolete-account-output')
    );

    expect(screen.queryByText('obsolete-account-output'))
      .not.toBeInTheDocument();
  });

  it('invalidates outstanding execution before unmount cleanup', async () => {
    const gate = deferred();

    runMock.mockReturnValueOnce(gate.promise);

    const completeSpy = vi.spyOn(
      sharedAdaptiveLoadingStore,
      'completeOperation'
    );

    const view = await renderStudio();

    clickRun();

    view.unmount();

    expect(disposeMock).toHaveBeenCalledTimes(1);

    completeSpy.mockClear();

    await finish(
      gate,
      completed('unmounted-result')
    );

    expect(completeSpy).not.toHaveBeenCalled();
  });

  it('ignores obsolete adaptive-loading cancellation callbacks', async () => {
    const first = deferred();
    const second = deferred();

    const startSpy = vi.spyOn(
      sharedAdaptiveLoadingStore,
      'startOperation'
    );

    runMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    await renderStudio();

    clickRun();

    const operations = startSpy.mock.calls
      .map(([op]) => op)
      .filter(op => op.category === 'studio-execution');

    expect(operations).toHaveLength(1);

    const oldCancel = operations[0].onCancel;

    expect(typeof oldCancel).toBe('function');

    clickStop();
    clickRun();

    cancelMock.mockClear();

    act(() => oldCancel());

    expect(cancelMock).not.toHaveBeenCalled();

    await finish(first, completed('obsolete-loading-output'));

    await finish(second, completed('new-loading-output'));

    expect(screen.getByText('new-loading-output'))
      .toBeInTheDocument();

    expect(screen.queryByText('obsolete-loading-output'))
      .not.toBeInTheDocument();
  });
});

describe('Batch 16.4.2F - Submission follow-up execution', () => {
  it('does not start a follow-up run after a cancelled submission', async () => {
    submitMock.mockResolvedValueOnce(cancelledReport());

    await renderStudio();

    const submit = screen.getByRole('button', {
      name: /^Submit$/i,
    });

    await act(async () => {
      fireEvent.click(submit);
    });

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(runMock).not.toHaveBeenCalled();
  });
});
