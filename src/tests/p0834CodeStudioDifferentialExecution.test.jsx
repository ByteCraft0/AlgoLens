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
  within,
  waitFor,
  act,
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
  setActiveAccountScope,
} from '../services/storageService.js';

import {
  createProject,
  clearAllProjects,
} from '../codestudio/projectStorage.js';

import {
  clearAllCodeDrafts,
} from '../codestudio/draftStorage.js';

import {
  clearAllVersionHistory,
} from '../codestudio/versionHistory.js';

import {
  clearAllRecoverySnapshots,
} from '../offline/projectRecovery.js';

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

let runMock;
let cancelMock;
let resetMock;

function completed(stdout = '42') {
  return {
    ok: true,
    cancelled: false,
    status: EXECUTION_STATUS.COMPLETED,
    stdout,
    output: [stdout],
    executionDurationMs: 1,
    events: [{
      line: 1,
      output: [stdout],
      locals: {},
      globals: {},
      callStack: [],
    }],
  };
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

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();

  setActiveAccountScope('p0834-differential-page');

  clearAllProjects();
  clearAllCodeDrafts();
  clearAllVersionHistory();
  clearAllRecoverySnapshots();

  runMock = vi.fn().mockResolvedValue(completed());

  cancelMock = vi.fn().mockReturnValue({
    confirmed: true,
  });

  createExecutionController.mockImplementation(
    options => {
      const actual =
        actualModule.createExecutionController(options);

      resetMock = vi.fn(
        (...args) => actual.resetOnAccountChange(...args)
      );

      return {
        ...actual,
        run: runMock,
        cancel: cancelMock,
        resetOnAccountChange: resetMock,
      };
    }
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();

  setActiveAccountScope(null);
});

function seedProject(name = 'Differential Project') {
  const result = createProject({
    name,
    files: [
      {
        name: 'main.js',
        content: 'console.log(42);',
      },
      {
        name: 'reference.js',
        content: 'console.log(42);',
      },
      {
        name: 'alternative.js',
        content: 'console.log(99);',
      },
    ],
  });

  expect(result.ok).toBe(true);

  return result.project;
}

async function renderStudio(projectId) {
  const view = render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>
          <CodeStudioPage />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );

  await screen.findByLabelText(
    'Code Editor Fallback'
  );

  if (projectId) {
    fireEvent.change(
      screen.getByLabelText('Active Project'),
      {
        target: { value: projectId },
      }
    );
  }

  return view;
}

function panel() {
  return within(
    screen.getByLabelText(
      'Algorithm Intelligence Center'
    )
  );
}

async function openDifferential() {
  if (!screen.queryByLabelText(
    'Algorithm Intelligence Center'
  )) {
    fireEvent.click(
      screen.getByTitle(
        'Algorithm Intelligence Center'
      )
    );

    await screen.findByLabelText(
      'Algorithm Intelligence Center',
      {},
      { timeout: 5000 }
    );
  }

  fireEvent.click(
    panel().getByRole('button', {
      name: 'Diff Test',
    })
  );
}

function startDiff() {
  fireEvent.click(
    panel().getByRole('button', {
      name: 'Run Differential Test',
    })
  );
}

function cancelDiff() {
  fireEvent.click(
    panel().getByRole('button', {
      name: 'Cancel Differential Test',
    })
  );
}

function runningButton() {
  return panel().getByRole('button', {
    name: 'Running Differential Checks...',
  });
}

function runNormal() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Run & Trace',
      exact: true,
    })
  );
}

async function resolveGate(gate, result = completed()) {
  await act(async () => {
    gate.resolve(result);
  });
}

async function expectCompletedBatch() {
  await waitFor(() => {
    expect(
      panel().getByText(
        /All 3 differential cases matched/
      )
    ).toBeInTheDocument();
  });
}

describe('Batch 16.4.4C44 - Differential page execution', () => {
  it('executes a complete differential batch', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    await expectCompletedBatch();

    expect(runMock).toHaveBeenCalledTimes(6);

    expect(runMock.mock.calls.map(
      ([params]) => params.entryFile
    )).toEqual([
      'main.js',
      'reference.js',
      'main.js',
      'reference.js',
      'main.js',
      'reference.js',
    ]);
  });

  it('uses identical inputs for every candidate-reference pair', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    await expectCompletedBatch();

    const calls = runMock.mock.calls;

    for (let index = 0; index < calls.length; index += 2) {
      expect(calls[index][0].stdin)
        .toBe(calls[index + 1][0].stdin);
    }
  });

  it('blocks duplicate differential starts', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(project.id);
    await openDifferential();

    const button = panel().getByRole('button', {
      name: 'Run Differential Test',
    });

    act(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    });

    expect(runMock).toHaveBeenCalledTimes(1);
    expect(runningButton()).toBeDisabled();

    await resolveGate(gate);
    await expectCompletedBatch();

    expect(runMock).toHaveBeenCalledTimes(6);
  });

  it('blocks normal execution while differential testing owns the controller', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    runNormal();

    expect(runMock).toHaveBeenCalledTimes(1);

    await resolveGate(gate);
    await expectCompletedBatch();

    expect(runMock).toHaveBeenCalledTimes(6);
  });

  it('blocks differential testing during normal execution', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(project.id);
    await openDifferential();

    runNormal();

    expect(
      panel().getByRole('button', {
        name: 'Run Differential Test',
      })
    ).toBeDisabled();

    expect(runMock).toHaveBeenCalledTimes(1);

    await resolveGate(gate);

    await waitFor(() => {
      expect(
        panel().getByRole('button', {
          name: 'Run Differential Test',
        })
      ).toBeEnabled();
    });
  });

  it('releases ownership after successful completion', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openDifferential();

    startDiff();
    await expectCompletedBatch();

    runNormal();

    await waitFor(() => {
      expect(runMock).toHaveBeenCalledTimes(7);
    });
  });

  it('reports execution failures separately from mismatches', async () => {
    const project = seedProject();

    runMock.mockResolvedValueOnce({
      ok: false,
      stdout: '',
      error: 'Candidate runtime failure',
    });

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    await waitFor(() => {
      expect(
        panel().getByText(
          /EXECUTION FAILURE:/
        )
      ).toBeInTheDocument();
    });

    expect(
      panel().getByText(
        'Candidate: Candidate runtime failure'
      )
    ).toBeInTheDocument();
  });

  it('reports genuine output mismatches', async () => {
    const project = seedProject();

    runMock
      .mockResolvedValueOnce(completed('42'))
      .mockResolvedValueOnce(completed('99'));

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    await waitFor(() => {
      expect(
        panel().getByText(/^MISMATCH:/)
      ).toBeInTheDocument();
    });
  });

  it('runs the explicitly selected reference implementation', async () => {
    const project = seedProject();

    await renderStudio(project.id);
    await openDifferential();

    const alternative = project.files.find(
      file => file.name === 'alternative.js'
    );

    fireEvent.change(
      panel().getByLabelText(
        'Reference Implementation File'
      ),
      {
        target: { value: alternative.id },
      }
    );

    startDiff();
    await expectCompletedBatch();

    expect(runMock.mock.calls[1][0].entryFile)
      .toBe('alternative.js');
  });
});

describe('Batch 16.4.4C44 - Differential cancellation races', () => {
  it('cancels an active differential operation', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    cancelMock.mockClear();

    cancelDiff();

    expect(cancelMock).toHaveBeenCalledTimes(1);

    expect(
      panel().getByRole('alert')
    ).toHaveTextContent(
      /Differential testing cancelled/
    );

    await resolveGate(gate);

    expect(runMock).toHaveBeenCalledTimes(1);
  });

  it('does not allow an obsolete differential batch to unlock a newer run', async () => {
    const project = seedProject();
    const oldGate = deferred();
    const newGate = deferred();

    runMock
      .mockImplementationOnce(() => oldGate.promise)
      .mockImplementationOnce(() => newGate.promise);

    await renderStudio(project.id);
    await openDifferential();

    startDiff();
    cancelDiff();

    startDiff();

    expect(runMock).toHaveBeenCalledTimes(2);

    await resolveGate(oldGate, completed('obsolete'));

    expect(runningButton()).toBeDisabled();

    expect(
      panel().queryByText(
        /All 3 differential cases matched/
      )
    ).not.toBeInTheDocument();

    await resolveGate(newGate);

    await expectCompletedBatch();

    expect(runMock).toHaveBeenCalledTimes(7);
  });

  it('cancels obsolete execution after source modification', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    cancelMock.mockClear();

    fireEvent.change(
      screen.getByLabelText('Code Editor Fallback'),
      {
        target: {
          value: 'console.log(123);',
        },
      }
    );

    expect(cancelMock).toHaveBeenCalled();

    await resolveGate(gate);

    expect(runMock).toHaveBeenCalledTimes(1);

    expect(
      panel().queryByText(
        /All 3 differential cases matched/
      )
    ).not.toBeInTheDocument();
  });

  it('cancels obsolete execution after project changes', async () => {
    const first = seedProject('First Project');
    const second = seedProject('Second Project');
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(first.id);
    await openDifferential();

    startDiff();

    cancelMock.mockClear();

    fireEvent.change(
      screen.getByLabelText('Active Project'),
      {
        target: { value: second.id },
      }
    );

    expect(cancelMock).toHaveBeenCalled();

    await resolveGate(gate);

    expect(runMock).toHaveBeenCalledTimes(1);
  });

  it('cancels differential execution after account changes', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    expect(runMock).toHaveBeenCalledTimes(1);

    resetMock.mockClear();

    await act(async () => {
      setActiveAccountScope(
        'p0834-differential-other-account'
      );
    });

    expect(resetMock).toHaveBeenCalledTimes(1);

    await resolveGate(
      gate,
      completed('obsolete-account-output')
    );

    expect(runMock).toHaveBeenCalledTimes(1);

    expect(
      screen.queryByText(
        /obsolete-account-output/
      )
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText(
        /All 3 differential cases matched/
      )
    ).not.toBeInTheDocument();
  });

  it('cancels the batch when the Intelligence Center closes', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    cancelMock.mockClear();

    fireEvent.click(
      panel().getByRole('button', {
        name: 'Close Intelligence Center',
      })
    );

    expect(cancelMock).toHaveBeenCalled();

    await resolveGate(gate);

    expect(runMock).toHaveBeenCalledTimes(1);
  });

  it('cancels the batch when leaving the differential tab', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    await renderStudio(project.id);
    await openDifferential();

    startDiff();

    cancelMock.mockClear();

    fireEvent.click(
      panel().getByRole('button', {
        name: 'Complexity',
      })
    );

    expect(cancelMock).toHaveBeenCalled();

    await resolveGate(gate);

    expect(runMock).toHaveBeenCalledTimes(1);
  });

  it('prevents additional executions after page unmount', async () => {
    const project = seedProject();
    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    const view = await renderStudio(project.id);

    await openDifferential();

    startDiff();

    view.unmount();

    await resolveGate(gate);

    expect(runMock).toHaveBeenCalledTimes(1);
  });
});