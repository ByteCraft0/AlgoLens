import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  cleanup,
} from '@testing-library/react';

import {
  StudioBottomPanel,
} from '../components/codestudio/StudioBottomPanel.jsx';

function setup(overrides = {}) {
  const props = {
    activeTab: 'output',
    collapsed: false,
    height: 240,
    rawInput: '',
    problems: [],
    currentEvent: null,
    events: [],
    stepIndex: 0,
    isPlaying: false,
    traceStale: false,
    testReport: null,
    onSelectTab: vi.fn(),
    onToggleCollapse: vi.fn(),
    onChangeHeight: vi.fn(),
    onInputChange: vi.fn(),
    onJumpToLine: vi.fn(),
    onStepChange: vi.fn(),
    onTogglePlay: vi.fn(),
    onContinue: vi.fn(),
    onStepOver: vi.fn(),
    onStepOut: vi.fn(),
    ...overrides,
  };

  const view = render(
    <StudioBottomPanel {...props} />
  );

  return { props, view };
}

function drag(y = 300, button = 0) {
  fireEvent.mouseDown(
    screen.getByTestId('bottom-panel-resizer'),
    { clientY: y, button }
  );
}

function move(y) {
  fireEvent.mouseMove(window, {
    clientY: y,
  });
}

function panel() {
  return screen.getByTestId('studio-bottom-panel');
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Batch 16.4.4A - Resize ownership', () => {
  it('resizes vertically using the initial drag height', () => {
    const { props } = setup();

    drag(300);
    move(260);

    expect(props.onChangeHeight)
      .toHaveBeenLastCalledWith(280);

    move(320);

    expect(props.onChangeHeight)
      .toHaveBeenLastCalledWith(220);
  });

  it('clamps resizing to the minimum height', () => {
    const { props } = setup();

    drag(300);
    move(1000);

    expect(props.onChangeHeight)
      .toHaveBeenLastCalledWith(120);
  });

  it('clamps resizing to the maximum height', () => {
    const { props } = setup();

    drag(300);
    move(-1000);

    expect(props.onChangeHeight)
      .toHaveBeenLastCalledWith(560);
  });

  it('removes resize listeners on mouseup', () => {
    const { props } = setup();

    drag();
    move(280);

    fireEvent.mouseUp(window);

    props.onChangeHeight.mockClear();

    move(250);

    expect(props.onChangeHeight)
      .not.toHaveBeenCalled();
  });

  it('terminates dragging when the window loses focus', () => {
    const { props } = setup();

    drag();

    fireEvent.blur(window);

    move(250);

    expect(props.onChangeHeight)
      .not.toHaveBeenCalled();
  });

  it('invalidates an earlier drag before starting another', () => {
    const { props } = setup();

    drag(300);
    drag(200);

    move(180);

    expect(props.onChangeHeight)
      .toHaveBeenCalledExactlyOnceWith(260);
  });

  it('does not resize after component unmount', () => {
    const { props, view } = setup();

    drag();

    view.unmount();

    move(200);

    expect(props.onChangeHeight)
      .not.toHaveBeenCalled();
  });

  it('terminates dragging when the panel collapses', () => {
    const { props, view } = setup();

    drag();

    view.rerender(
      <StudioBottomPanel
        {...props}
        collapsed
      />
    );

    move(200);

    expect(props.onChangeHeight)
      .not.toHaveBeenCalled();

    expect(panel()).toHaveStyle({
      height: '36px',
    });
  });

  it('terminates dragging when the panel is maximized', () => {
    const { props, view } = setup();

    drag();

    view.rerender(
      <StudioBottomPanel
        {...props}
        maximized
      />
    );

    move(200);

    expect(props.onChangeHeight)
      .not.toHaveBeenCalled();
  });

  it('does not begin resizing with a secondary mouse button', () => {
    const { props } = setup();

    drag(300, 2);
    move(200);

    expect(props.onChangeHeight)
      .not.toHaveBeenCalled();
  });

  it.each([NaN, Infinity, undefined, '240'])(
    'uses a safe fallback for invalid height: %s',
    height => {
      setup({ height });

      expect(panel()).toHaveStyle({
        height: '220px',
      });
    }
  );

  it.each([
    [-20, '120px'],
    [1000, '560px'],
  ])('normalizes out-of-range height', (height, expected) => {
    setup({ height });

    expect(panel()).toHaveStyle({
      height: expected,
    });
  });

  it('supports keyboard-accessible height adjustment buttons', () => {
    const { props } = setup({
      height: 140,
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Decrease Panel Height',
      })
    );

    expect(props.onChangeHeight)
      .toHaveBeenLastCalledWith(120);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Increase Panel Height',
      })
    );

    expect(props.onChangeHeight)
      .toHaveBeenLastCalledWith(180);
  });
});

describe('Batch 16.4.4A - Execution output integrity', () => {
  it('renders string-based educational JavaScript output', () => {
    setup({
      currentEvent: {
        output: 'first line\r\nsecond line',
      },
    });

    expect(screen.getByText('first line'))
      .toBeInTheDocument();

    expect(screen.getByText('second line'))
      .toBeInTheDocument();
  });

  it('preserves zero-valued scalar output', () => {
    setup({
      currentEvent: {
        output: 0,
      },
    });

    expect(screen.getByText('0'))
      .toBeInTheDocument();
  });

  it('renders array-based runtime output', () => {
    setup({
      pythonOutput: {
        stdout: ['Hello', 42, null],
        stderr: ['Runtime warning'],
      },
    });

    expect(screen.getByText('Hello'))
      .toBeInTheDocument();

    expect(screen.getByText('42'))
      .toBeInTheDocument();

    expect(screen.getByText('Runtime warning'))
      .toBeInTheDocument();
  });

  it('supports the legacy runtime output field', () => {
    setup({
      pythonOutput: {
        output: 'Legacy output',
      },
    });

    expect(screen.getByText('Legacy output'))
      .toBeInTheDocument();
  });

  it('does not replace explicitly empty stdout with legacy output', () => {
    setup({
      pythonOutput: {
        stdout: '',
        output: 'OBSOLETE_OUTPUT',
      },
    });

    expect(screen.queryByText('OBSOLETE_OUTPUT'))
      .not.toBeInTheDocument();

    expect(screen.getByText(
      'Program finished with no output.'
    )).toBeInTheDocument();
  });

  it('handles null output without crashing', () => {
    setup({
      pythonOutput: {
        stdout: null,
        stderr: null,
      },
    });

    expect(screen.getByText(
      'Program finished with no output.'
    )).toBeInTheDocument();
  });

  it('renders stderr when stdout is empty', () => {
    setup({
      pythonOutput: {
        stdout: '',
        stderr: 'Compiler diagnostic',
      },
    });

    expect(screen.getByText('Compiler diagnostic'))
      .toBeInTheDocument();

    expect(screen.queryByText(
      'Program finished with no output.'
    )).not.toBeInTheDocument();
  });

  it('preserves valid compiler warnings with missing locations', () => {
    setup({
      pythonOutput: {
        compilerDiagnostics: [
          null,
          { severity: 'warning', message: 'Unused variable' },
          { severity: 'error', message: 'Not a warning' },
        ],
      },
    });

    expect(screen.getByTestId(
      'compiler-warnings-panel'
    )).toHaveTextContent('Compiler Warnings (1)');

    expect(screen.getByText(
      'main.c:1:1: Unused variable'
    )).toBeInTheDocument();
  });

  it('displays valid runtime metrics', () => {
    setup({
      pythonOutput: {
        languageId: 'python',
        pythonVersion: '3.12',
        compileDurationMs: 0,
        executionDurationMs: 15,
        memoryUsageBytes: 1048576,
      },
    });

    expect(screen.getByText('Python 3.12'))
      .toBeInTheDocument();

    expect(screen.getByText(/Compile 0 ms/))
      .toBeInTheDocument();

    expect(screen.getByText(/Run 15 ms/))
      .toBeInTheDocument();

    expect(screen.getByText(/Wasm Mem 1.0 MB/))
      .toBeInTheDocument();
  });

  it('suppresses invalid runtime metrics', () => {
    setup({
      pythonOutput: {
        compileDurationMs: NaN,
        executionDurationMs: Infinity,
        durationMs: -5,
        memoryUsageBytes: Infinity,
      },
    });

    expect(panel()).not.toHaveTextContent('NaN');
    expect(panel()).not.toHaveTextContent('Infinity');
    expect(panel()).not.toHaveTextContent('Wasm Mem');
    expect(panel()).toHaveTextContent('Run N/A');
  });

  it('falls back to the valid legacy duration', () => {
    setup({
      pythonOutput: {
        executionDurationMs: NaN,
        durationMs: 12,
      },
    });

    expect(screen.getByText(/Run 12 ms/))
      .toBeInTheDocument();
  });

  it('handles output values without a usable string conversion', () => {
    setup({
      currentEvent: {
        output: Object.create(null),
      },
    });

    expect(screen.getByText('[Unavailable value]'))
      .toBeInTheDocument();
  });
});

describe('Batch 16.4.4A - Debug data integrity', () => {
  it('handles missing local and global scope records', () => {
    setup({
      activeTab: 'variables',
      currentEvent: {},
    });

    expect(screen.getAllByText('None'))
      .toHaveLength(2);
  });

  it('renders circular values without crashing', () => {
    const circular = { value: 42 };

    circular.self = circular;

    setup({
      activeTab: 'variables',
      currentEvent: {
        locals: { circular },
        globals: {},
      },
    });

    expect(panel()).toHaveTextContent('[Circular]');
    expect(panel()).toHaveTextContent('42');
  });

  it('does not incorrectly label repeated shared references as circular', () => {
    const shared = { value: 42 };

    setup({
      activeTab: 'variables',
      currentEvent: {
        locals: {
          sharedGraph: {
            first: shared,
            second: shared,
          },
        },
        globals: {},
      },
    });

    expect(panel()).not.toHaveTextContent('[Circular]');

    expect(panel()).toHaveTextContent(
      '{"first":{"value":42},"second":{"value":42}}'
    );
  });

  it('renders BigInt and undefined variable values', () => {
    setup({
      activeTab: 'variables',
      currentEvent: {
        locals: {
          large: 9007199254740993n,
          missing: undefined,
        },
        globals: {},
      },
    });

    expect(panel()).toHaveTextContent(
      '9007199254740993n'
    );

    expect(panel()).toHaveTextContent('undefined');
  });

  it('renders nested BigInt values', () => {
    setup({
      activeTab: 'variables',
      currentEvent: {
        locals: {
          nested: { value: 42n },
        },
        globals: {},
      },
    });

    expect(panel()).toHaveTextContent(
      '{"value":"42n"}'
    );
  });

  it('handles missing call-stack data', () => {
    setup({
      activeTab: 'callstack',
      currentEvent: {},
    });

    expect(panel()).toBeInTheDocument();
  });

  it('filters malformed call-stack entries', () => {
    setup({
      activeTab: 'callstack',
      currentEvent: {
        callStack: [
          null,
          false,
          { id: 'f', name: 'main', line: 2 },
          {},
        ],
      },
    });

    expect(screen.getByText('main (L2)'))
      .toBeInTheDocument();

    expect(screen.getByText('Anonymous (L?)'))
      .toBeInTheDocument();
  });

  it('falls back to output for unsupported debugger tabs', () => {
    setup({
      activeTab: 'timeline',
      supportsTimeTravel: false,
      pythonOutput: {
        stdout: 'Native execution output',
      },
    });

    expect(screen.getByText('Native execution output'))
      .toBeInTheDocument();

    expect(screen.queryByLabelText('Jump to Start'))
      .not.toBeInTheDocument();

    expect(screen.getByRole('tab', {
      name: 'Output',
    })).toHaveAttribute('aria-selected', 'true');
  });

  it('normalizes an out-of-range trace step', () => {
    setup({
      events: [{}, {}],
      stepIndex: 500,
    });

    expect(screen.getByLabelText(
      'Execution Timeline Scrub'
    )).toHaveValue('1');

    expect(screen.getByText('2 / 2'))
      .toBeInTheDocument();
  });

  it('handles missing problem and event collections', () => {
    setup({
      activeTab: 'problems',
      problems: null,
      events: null,
    });

    expect(screen.getByText(
      'No syntax or subset constraint problems detected.'
    )).toBeInTheDocument();

    expect(screen.getByLabelText('Jump to Start'))
      .toBeDisabled();
  });

  it('handles a supported report with missing results', () => {
    setup({
      activeTab: 'tests',
      testReport: {
        supported: true,
        passedCount: 0,
        totalCount: 0,
        allPassed: false,
      },
    });

    expect(screen.getByText(
      'Passed 0 / 0 test cases'
    )).toBeInTheDocument();
  });

  it('filters malformed test-report records', () => {
    setup({
      activeTab: 'tests',
      testReport: {
        supported: true,
        passedCount: 1,
        totalCount: 1,
        allPassed: true,
        results: [
          null,
          false,
          {
            passed: true,
            name: 'Example',
            expectedOutput: 42,
            actualOutput: 42,
          },
        ],
      },
    });

    expect(screen.getByText('PASS: Example'))
      .toBeInTheDocument();

    expect(screen.getByText('Actual: 42'))
      .toBeInTheDocument();
  });

  it('displays unsupported test-report feedback', () => {
    setup({
      activeTab: 'tests',
      testReport: {
        supported: false,
        message: 'Unsupported test execution mode',
      },
    });

    expect(screen.getByText(
      'Unsupported test execution mode'
    )).toBeInTheDocument();
  });
});