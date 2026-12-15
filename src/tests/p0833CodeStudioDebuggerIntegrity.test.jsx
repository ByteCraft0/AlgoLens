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
  within,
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

const SOURCE = [
  'let a = 1;',
  'let b = 2;',
  'let c = 3;',
  'let d = 4;',
  'let e = 5;',
  'let f = 6;',
  'console.log(a + b);',
  '// end',
].join('\n');

function frame(line, depth, index) {
  return {
    line,
    eventType: 'assignment',
    instruction: `Frame ${index}`,
    output: [`TRACE_FRAME_${index}`],
    locals: { index },
    globals: {},
    arrays: [],
    callStack: Array.from(
      { length: depth },
      (_, i) => ({
        id: `stack-${i}`,
        name: `function-${i}`,
        line,
      })
    ),
  };
}

const TRACE = [
  frame(1, 1, 0),
  frame(2, 1, 1),
  frame(3, 2, 2),
  frame(4, 3, 3),
  frame(5, 2, 4),
  frame(6, 1, 5),
  frame(7, 1, 6),
  frame(8, 0, 7),
];

function completed(events = TRACE) {
  return {
    ok: true,
    cancelled: false,
    status: EXECUTION_STATUS.COMPLETED,
    stdout: 'complete',
    output: ['complete'],
    executionDurationMs: 1,
    events,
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

let controller;
let runMock;
let cancelMock;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();

  setActiveAccountScope('p0833-debugger');

  clearAllProjects();
  clearAllCodeDrafts();
  clearAllVersionHistory();
  clearAllRecoverySnapshots();

  controller = undefined;

  runMock = vi.fn().mockResolvedValue(completed());

  cancelMock = vi.fn(() => ({
    confirmed: true,
    mode: 'mock-terminated',
  }));

  createExecutionController.mockImplementation(options => {
    const real = actualModule.createExecutionController(
      options
    );

    controller = {
      ...real,
      run: runMock,
      cancel: cancelMock,
      resetOnAccountChange: vi.fn(),
      dispose: vi.fn(() => real.dispose()),
    };

    return controller;
  });
});

afterEach(() => {
  cleanup();

  vi.useRealTimers();

  setActiveAccountScope(null);

  sharedAdaptiveLoadingStore.clearByCategory(
    'studio-execution'
  );

  vi.restoreAllMocks();

  createExecutionController.mockClear();
});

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

  editSource(SOURCE);

  return view;
}

function editSource(value) {
  fireEvent.change(
    screen.getByLabelText('Code Editor Fallback'),
    { target: { value } }
  );
}

function bottom() {
  return within(
    screen.getByTestId('studio-bottom-panel')
  );
}

function button(name) {
  return bottom().getByRole('button', { name });
}

function scrubber() {
  return bottom().getByLabelText(
    'Execution Timeline Scrub'
  );
}

function position(index) {
  expect(scrubber()).toHaveValue(String(index));
}

function scrub(index) {
  fireEvent.change(
    scrubber(),
    { target: { value: String(index) } }
  );
}

function openInspector() {
  const expand = screen.queryByLabelText(
    'Expand Debug Inspector'
  );

  if (expand) fireEvent.click(expand);

  return within(
    screen.getByLabelText('Debugging Inspector')
  );
}

function setBreakpoint(line) {
  const inspector = openInspector();

  fireEvent.change(
    inspector.getByLabelText('Breakpoint Line Number'),
    { target: { value: String(line) } }
  );

  fireEvent.click(
    inspector.getByRole('button', {
      name: 'Toggle Line',
    })
  );
}

function breakpointLines() {
  return openInspector().getByText(/^Lines:/);
}

async function runTrace() {
  fireEvent.click(
    screen.getByRole('button', {
      name: /^Run & Trace$/,
    })
  );

  await waitFor(() => {
    expect(runMock).toHaveBeenCalled();
  });

  await waitFor(() => {
    expect(button('Jump to Start')).toBeEnabled();
  });
}

function selectTab(name) {
  fireEvent.click(
    bottom().getByRole('tab', { name })
  );
}

async function tick(milliseconds = 240) {
  await act(async () => {
    vi.advanceTimersByTime(milliseconds);
  });
}

async function resolveRun(gate, result) {
  await act(async () => {
    gate.resolve(result);
    await gate.promise;
  });
}

describe('Batch 16.4.4B34 - Page breakpoint integrity', () => {
  it('creates a valid source breakpoint', async () => {
    await renderStudio();

    setBreakpoint(3);

    expect(breakpointLines())
      .toHaveTextContent('Lines: 3');
  });

  it('rejects a breakpoint beyond the final source line', async () => {
    await renderStudio();

    setBreakpoint(999);

    expect(breakpointLines())
      .toHaveTextContent('Lines: None');
  });

  it('toggles an existing breakpoint off', async () => {
    await renderStudio();

    setBreakpoint(3);
    setBreakpoint(3);

    expect(breakpointLines())
      .toHaveTextContent('Lines: None');
  });

  it('clears all active breakpoints', async () => {
    await renderStudio();

    setBreakpoint(2);
    setBreakpoint(4);

    fireEvent.click(
      openInspector().getByRole('button', {
        name: 'Clear All',
      })
    );

    expect(breakpointLines())
      .toHaveTextContent('Lines: None');
  });

  it('clears breakpoints when source changes', async () => {
    await renderStudio();

    setBreakpoint(3);

    editSource(`// changed\n${SOURCE}`);

    expect(breakpointLines())
      .toHaveTextContent('Lines: None');
  });

  it('preserves breakpoints when only input changes', async () => {
    await renderStudio();

    setBreakpoint(3);

    selectTab('Input');

    fireEvent.change(
      screen.getByLabelText('Program Input'),
      { target: { value: '[1, 2]' } }
    );

    expect(breakpointLines())
      .toHaveTextContent('Lines: 3');
  });

  it('does not carry breakpoints into a new project', async () => {
    await renderStudio();

    setBreakpoint(3);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'New Project',
      })
    );

    expect(breakpointLines())
      .toHaveTextContent('Lines: None');
  });

  it('does not carry breakpoints across account changes', async () => {
    await renderStudio();

    setBreakpoint(3);

    await act(async () => {
      setActiveAccountScope('p0833-debugger-other');
    });

    expect(breakpointLines())
      .toHaveTextContent('Lines: None');
  });
});

describe('Batch 16.4.4B34 - Page trace navigation', () => {
  it('starts at the first breakpoint when tracing', async () => {
    await renderStudio();

    setBreakpoint(3);
    setBreakpoint(6);

    await runTrace();

    position(2);
  });

  it('continues to the next breakpoint', async () => {
    await renderStudio();

    setBreakpoint(3);
    setBreakpoint(6);

    await runTrace();

    fireEvent.click(button('Continue'));

    position(5);
  });

  it('continues to completion without another breakpoint', async () => {
    await renderStudio();

    await runTrace();

    fireEvent.click(button('Continue'));

    position(7);
  });

  it('steps over nested function frames', async () => {
    await renderStudio();

    await runTrace();

    scrub(1);

    fireEvent.click(button('Step Over'));

    position(5);
  });

  it('steps out to the next shallower call stack', async () => {
    await renderStudio();

    await runTrace();

    scrub(2);

    fireEvent.click(button('Step Out'));

    position(5);
  });

  it('supports bounded backward and forward navigation', async () => {
    await renderStudio();

    await runTrace();

    position(0);

    expect(button('Step Backward')).toBeDisabled();

    fireEvent.click(button('Step Forward'));

    position(1);

    fireEvent.click(button('Step Backward'));

    position(0);

    fireEvent.click(button('Jump to End'));

    position(7);

    expect(button('Step Forward')).toBeDisabled();
  });

  it('disables navigation after source changes', async () => {
    await renderStudio();

    await runTrace();

    editSource(`// modified\n${SOURCE}`);

    expect(button('Jump to Start')).toBeDisabled();
    expect(button('Play Trace')).toBeDisabled();
    expect(button('Continue')).toBeDisabled();
    expect(scrubber()).toBeDisabled();
  });

  it('disables navigation after input changes', async () => {
    await renderStudio();

    await runTrace();

    selectTab('Input');

    fireEvent.change(
      screen.getByLabelText('Program Input'),
      { target: { value: '[42]' } }
    );

    expect(button('Play Trace')).toBeDisabled();
    expect(button('Step Over')).toBeDisabled();
  });
});

describe('Batch 16.4.4B34 - Playback ownership', () => {
  it('advances and pauses playback deterministically', async () => {
    await renderStudio();

    await runTrace();

    vi.useFakeTimers();

    fireEvent.click(button('Play Trace'));

    await tick();

    position(1);

    fireEvent.click(button('Pause Playback'));

    await tick(1000);

    position(1);
  });

  it('stops immediately upon reaching a breakpoint', async () => {
    await renderStudio();

    await runTrace();

    setBreakpoint(2);

    vi.useFakeTimers();

    fireEvent.click(button('Play Trace'));

    await tick();

    position(1);

    expect(button('Play Trace')).toBeEnabled();
  });

  it('stops immediately upon reaching the final frame', async () => {
    await renderStudio();

    await runTrace();

    scrub(6);

    vi.useFakeTimers();

    fireEvent.click(button('Play Trace'));

    await tick();

    position(7);

    expect(button('Play Trace')).toBeEnabled();
  });

  it('restarts playback from the beginning after completion', async () => {
    await renderStudio();

    await runTrace();

    fireEvent.click(button('Jump to End'));

    vi.useFakeTimers();

    fireEvent.click(button('Play Trace'));

    position(0);

    await tick();

    position(1);
  });

  it('manual Step Over interrupts active playback', async () => {
    await renderStudio();

    await runTrace();

    scrub(1);

    vi.useFakeTimers();

    fireEvent.click(button('Play Trace'));

    fireEvent.click(button('Step Over'));

    position(5);

    await tick(1000);

    position(5);

    expect(button('Play Trace')).toBeEnabled();
  });

  it('manual Step Out interrupts active playback', async () => {
    await renderStudio();

    await runTrace();

    scrub(2);

    vi.useFakeTimers();

    fireEvent.click(button('Play Trace'));

    fireEvent.click(button('Step Out'));

    position(5);

    await tick(1000);

    position(5);
  });
});

describe('Batch 16.4.4B34 - Execution snapshot ownership', () => {
  it('invalidates a pending trace when source is edited', async () => {
    await renderStudio();

    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: /^Run & Trace$/,
      })
    );

    await waitFor(() => {
      expect(runMock).toHaveBeenCalledTimes(1);
    });

    editSource('console.log("New source");');

    expect(cancelMock).toHaveBeenCalled();

    await resolveRun(gate, completed());

    expect(screen.queryByText('TRACE_FRAME_0'))
      .not.toBeInTheDocument();

    expect(button('Play Trace')).toBeDisabled();
  });

  it('invalidates a pending trace when input is edited', async () => {
    await renderStudio();

    const gate = deferred();

    runMock.mockImplementationOnce(
      () => gate.promise
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: /^Run & Trace$/,
      })
    );

    await waitFor(() => {
      expect(runMock).toHaveBeenCalledTimes(1);
    });

    selectTab('Input');

    fireEvent.change(
      screen.getByLabelText('Program Input'),
      { target: { value: '[99]' } }
    );

    expect(cancelMock).toHaveBeenCalled();

    await resolveRun(gate, completed());

    expect(button('Play Trace')).toBeDisabled();
  });
});