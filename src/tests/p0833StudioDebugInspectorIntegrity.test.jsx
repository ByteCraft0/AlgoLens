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
  StudioDebugInspector,
} from '../components/codestudio/StudioDebugInspector.jsx';

function setup(overrides = {}) {
  const props = {
    collapsed: false,
    breakpoints: new Set(),
    bpLineInput: '1',
    currentEvent: null,
    onToggleCollapse: vi.fn(),
    onBpLineInputChange: vi.fn(),
    onToggleBreakpoint: vi.fn(),
    onClearBreakpoints: vi.fn(),
    ...overrides,
  };

  const view = render(
    <StudioDebugInspector {...props} />
  );

  return { props, view };
}

function toggleButton() {
  return screen.getByRole('button', {
    name: 'Toggle Line',
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Batch 16.4.4B - Breakpoint integrity', () => {
  it('supports expanding the collapsed inspector', () => {
    const { props } = setup({
      collapsed: true,
    });

    fireEvent.click(
      screen.getByLabelText('Expand Debug Inspector')
    );

    expect(props.onToggleCollapse)
      .toHaveBeenCalledTimes(1);
  });

  it('supports collapsing the expanded inspector', () => {
    const { props } = setup();

    fireEvent.click(
      screen.getByLabelText('Collapse Debug Inspector')
    );

    expect(props.onToggleCollapse)
      .toHaveBeenCalledTimes(1);
  });

  it('displays breakpoint lines in numeric order', () => {
    setup({
      breakpoints: new Set([12, 2, 5]),
    });

    expect(screen.getByText('Breakpoints (3)'))
      .toBeInTheDocument();

    expect(screen.getByText('Lines: 2, 5, 12'))
      .toBeInTheDocument();
  });

  it('deduplicates array-based breakpoint inventories', () => {
    setup({
      breakpoints: [5, 2, 5, 2],
    });

    expect(screen.getByText('Breakpoints (2)'))
      .toBeInTheDocument();

    expect(screen.getByText('Lines: 2, 5'))
      .toBeInTheDocument();
  });

  it('filters invalid breakpoint records', () => {
    setup({
      breakpoints: new Set([
        1, 3, 0, -1, 2.5, NaN, Infinity, '8',
      ]),
    });

    expect(screen.getByText('Breakpoints (2)'))
      .toBeInTheDocument();

    expect(screen.getByText('Lines: 1, 3'))
      .toBeInTheDocument();
  });

  it.each([null, undefined, {}, 'invalid'])(
    'handles malformed breakpoint inventories safely',
    breakpoints => {
      setup({ breakpoints });

      expect(screen.getByText('Breakpoints (0)'))
        .toBeInTheDocument();

      expect(screen.getByText('Lines: None'))
        .toBeInTheDocument();
    }
  );

  it('requests clearing existing breakpoints', () => {
    const { props } = setup({
      breakpoints: new Set([1, 4]),
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Clear All',
      })
    );

    expect(props.onClearBreakpoints)
      .toHaveBeenCalledTimes(1);
  });

  it('does not show clear action without breakpoints', () => {
    setup();

    expect(screen.queryByRole('button', {
      name: 'Clear All',
    })).not.toBeInTheDocument();
  });

  it.each([
    '',
    '0',
    '-1',
    '1.5',
    'NaN',
    'Infinity',
    '1e3',
    '9007199254740992',
  ])('rejects invalid breakpoint input: %s', bpLineInput => {
    const { props } = setup({ bpLineInput });

    expect(toggleButton()).toBeDisabled();

    fireEvent.click(toggleButton());

    expect(props.onToggleBreakpoint)
      .not.toHaveBeenCalled();
  });

  it.each(['1', '25', '100', ' 12 '])(
    'accepts a positive integer breakpoint: %s',
    bpLineInput => {
      const { props } = setup({ bpLineInput });

      expect(toggleButton()).toBeEnabled();

      fireEvent.click(toggleButton());

      expect(props.onToggleBreakpoint)
        .toHaveBeenCalledExactlyOnceWith(
          bpLineInput.trim()
        );
    }
  );

  it('forwards breakpoint input changes', () => {
    const { props } = setup();

    fireEvent.change(
      screen.getByLabelText('Breakpoint Line Number'),
      { target: { value: '7' } }
    );

    expect(props.onBpLineInputChange)
      .toHaveBeenCalledExactlyOnceWith('7');
  });
});

describe('Batch 16.4.4B - Snapshot presentation', () => {
  it('displays the initial execution guidance', () => {
    setup();

    expect(screen.getByText(
      /Run code to inspect active line/
    )).toBeInTheDocument();
  });

  it('renders a valid execution snapshot', () => {
    setup({
      currentEvent: {
        eventType: 'assignment',
        instruction: 'Update array',
        arrays: [{
          name: 'numbers',
          values: [1, 2, 3],
        }],
      },
    });

    expect(screen.getByText('assignment'))
      .toBeInTheDocument();

    expect(screen.getByText('numbers [3]'))
      .toBeInTheDocument();

    expect(screen.getByText('Array State'))
      .toBeInTheDocument();
  });

  it('handles missing snapshot metadata', () => {
    setup({
      currentEvent: {},
    });

    expect(screen.getByText('Unknown'))
      .toBeInTheDocument();
  });

  it.each([null, {}, 'invalid', 42])(
    'handles malformed array snapshot inventories',
    arrays => {
      setup({
        currentEvent: { arrays },
      });

      expect(screen.queryByText('Array State'))
        .not.toBeInTheDocument();
    }
  );

  it('filters malformed array records', () => {
    setup({
      currentEvent: {
        arrays: [
          null,
          {},
          { name: 'invalid', values: null },
          { name: 'also-invalid', values: 'abc' },
          { name: 'valid', values: [7] },
        ],
      },
    });

    expect(screen.getByText('valid [1]'))
      .toBeInTheDocument();

    expect(screen.queryByText(/also-invalid/))
      .not.toBeInTheDocument();
  });

  it('explicitly reports truncated array values', () => {
    setup({
      currentEvent: {
        arrays: [{
          name: 'large',
          values: Array.from(
            { length: 25 },
            (_, index) => `value-${index}`
          ),
        }],
      },
    });

    expect(screen.getByText('large [25]'))
      .toBeInTheDocument();

    expect(screen.getByText('value-19'))
      .toBeInTheDocument();

    expect(screen.queryByText('value-20'))
      .not.toBeInTheDocument();

    expect(screen.getByText('+5 more values'))
      .toBeInTheDocument();
  });

  it('explicitly reports additional hidden arrays', () => {
    setup({
      currentEvent: {
        arrays: [
          { name: 'first', values: [1] },
          { name: 'second', values: [2] },
          { name: 'third', values: [3] },
        ],
      },
    });

    expect(screen.getByText('first [1]'))
      .toBeInTheDocument();

    expect(screen.getByText('second [1]'))
      .toBeInTheDocument();

    expect(screen.queryByText('third [1]'))
      .not.toBeInTheDocument();

    expect(screen.getByText('+1 more arrays'))
      .toBeInTheDocument();
  });

  it('renders BigInt values safely', () => {
    setup({
      currentEvent: {
        arrays: [{
          name: 'large',
          values: [9007199254740993n],
        }],
      },
    });

    expect(screen.getByText('9007199254740993n'))
      .toBeInTheDocument();
  });

  it('handles values without string conversion', () => {
    setup({
      currentEvent: {
        arrays: [{
          name: 'unusual',
          values: [Object.create(null)],
        }],
      },
    });

    expect(screen.getByText('[Unavailable value]'))
      .toBeInTheDocument();
  });

  it('bounds unusually long displayed values', () => {
    const value = 'x'.repeat(1000);

    setup({
      currentEvent: {
        arrays: [{
          name: 'long',
          values: [value],
        }],
      },
    });

    expect(screen.getByText(
      'x'.repeat(240) + '...'
    )).toBeInTheDocument();

    expect(screen.queryByText(value))
      .not.toBeInTheDocument();
  });

  it('preserves the distinction between null and undefined', () => {
    setup({
      currentEvent: {
        arrays: [{
          name: 'mixed',
          values: [null, undefined],
        }],
      },
    });

    expect(screen.getByText('null'))
      .toBeInTheDocument();

    expect(screen.getByText('undefined'))
      .toBeInTheDocument();
  });
});