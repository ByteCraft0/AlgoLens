import { describe, it, expect } from 'vitest';

import {
  render,
  screen,
} from '@testing-library/react';

import {
  ArrayVisualizer,
  buildUniqueIdentityKeys,
} from '../visualizers/ArrayVisualizer.jsx';

import {
  StringVisualizer,
} from '../components/visualizers/StringVisualizer.jsx';

import {
  SettingsProvider,
} from '../context/SettingsContext.jsx';

function arrayView(state, props = {}) {
  return (
    <SettingsProvider>
      <ArrayVisualizer
        state={state}
        displayMode="bars"
        {...props}
      />
    </SettingsProvider>
  );
}

function stringFrame(panel = {}, visualMode = 'pattern') {
  return {
    stepIndex: 0,
    operationType: 'compare',
    explanation: 'Visualization integrity fixture',
    metadata: {
      visualMode,
      algorithmId: 'naive-pattern-search',
      panel,
    },
  };
}

function assertFiniteSvg(container) {
  const svg = container.querySelector('svg');

  expect(svg).not.toBeNull();

  for (const node of svg.querySelectorAll('*')) {
    for (const attribute of [
      'x',
      'y',
      'width',
      'height',
      'x1',
      'x2',
      'y1',
      'y2',
      'cx',
      'cy',
    ]) {
      const value = node.getAttribute(attribute);

      if (value === null) continue;

      expect(value).not.toMatch(/NaN|Infinity/);
    }
  }
}

describe('Batch 4 - Array identity integrity', () => {
  it('generates no keys for empty input', () => {
    expect(buildUniqueIdentityKeys([]))
      .toEqual([]);
  });

  it('generates unique keys for duplicate values', () => {
    const keys = buildUniqueIdentityKeys(
      [5, 5, 5, 5]
    );

    expect(new Set(keys).size).toBe(4);
  });

  it('generates unique keys for duplicate tags', () => {
    const keys = buildUniqueIdentityKeys(
      [5, 5, 5],
      ['a', 'a', 'a']
    );

    expect(new Set(keys).size).toBe(3);
  });

  it('preserves tagged element identity across permutations', () => {
    const original = buildUniqueIdentityKeys(
      [3, 1, 2],
      ['a', 'b', 'c']
    );

    const moved = buildUniqueIdentityKeys(
      [1, 2, 3],
      ['b', 'c', 'a']
    );

    expect(moved).toEqual([
      original[1],
      original[2],
      original[0],
    ]);
  });

  it('keeps the logical hole identity distinct', () => {
    const keys = buildUniqueIdentityKeys(
      [2, 2, 2],
      null,
      1
    );

    expect(keys[1]).toBe('hole-1');
    expect(new Set(keys).size).toBe(3);
  });

  it('supports zero as a logical hole index', () => {
    expect(
      buildUniqueIdentityKeys([1, 2], null, 0)[0]
    ).toBe('hole-0');
  });

  it('does not mutate input values or tags', () => {
    const values = Object.freeze([3, 3, 1]);
    const tags = Object.freeze(['a', 'b', 'c']);

    buildUniqueIdentityKeys(values, tags);

    expect(values).toEqual([3, 3, 1]);
    expect(tags).toEqual(['a', 'b', 'c']);
  });
});

describe('Batch 4 - Array rendering integrity', () => {
  it.each([
    [],
    null,
    undefined,
    {},
  ])('renders an empty state for %j', state => {
    render(arrayView(state));

    expect(
      screen.getByText('No Data in Array')
    ).toBeInTheDocument();
  });

  it.each([
    [0],
    [0, 0, 0],
    [1, 2, 3],
    [-1, -2, -3],
    [-10, 0, 3],
    [-3, 0, 10],
    [-100, 1],
    [-1, 100],
    [1e308, -1e308],
    [Number.MAX_SAFE_INTEGER, -1],
  ])('maintains finite SVG geometry for %j', (...values) => {
    const array = values.flat();

    const view = render(arrayView(array));

    assertFiniteSvg(view.container);
  });

  it('maintains finite geometry after changing the array', () => {
    const view = render(
      arrayView([1, 3, 2])
    );

    assertFiniteSvg(view.container);

    view.rerender(
      arrayView([-100, 20, 0])
    );

    assertFiniteSvg(view.container);
  });

  it('maintains finite geometry when switching display modes', () => {
    const view = render(
      arrayView([3, 2, 1])
    );

    view.rerender(
      arrayView([3, 2, 1], {
        displayMode: 'cells',
      })
    );

    view.rerender(
      arrayView([1, 2, 3], {
        displayMode: 'bars',
      })
    );

    assertFiniteSvg(view.container);
  });

  it('renders the extracted insertion key', () => {
    render(
      arrayView([2, 5, 5], {
        metadata: {
          insertion: {
            keyValue: 3,
            keyOriginIndex: 2,
            holeIndex: 1,
            phase: 'compare',
          },
        },
      })
    );

    expect(
      screen.getByTestId('extracted-key-value')
    ).toHaveTextContent('3');

    expect(
      screen.getByTestId('logical-hole-badge')
    ).toHaveTextContent('Hole: [1]');
  });

  it('preserves zero as an active insertion key', () => {
    render(
      arrayView([1, 2], {
        metadata: {
          insertion: {
            keyValue: 0,
            keyOriginIndex: 1,
            holeIndex: 0,
            phase: 'compare',
          },
        },
      })
    );

    expect(
      screen.getByTestId('extracted-key-value')
    ).toHaveTextContent('0');
  });

  it('does not display an active key after completion', () => {
    render(
      arrayView([1, 2], {
        metadata: {
          insertion: {
            keyValue: 1,
            phase: 'complete',
          },
        },
      })
    );

    expect(
      screen.getByTestId('extracted-key-empty')
    ).toBeInTheDocument();
  });
});

describe('Batch 4 - String visualization integrity', () => {
  it('renders nothing without an execution frame', () => {
    const view = render(
      <StringVisualizer frame={null} />
    );

    expect(view.container.firstChild).toBeNull();
  });

  it('renders empty text safely', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: '',
          pattern: '',
        })}
      />
    );

    expect(screen.getByText('Empty text'))
      .toBeInTheDocument();
  });

  it.each([
    null,
    42,
    [],
    'invalid',
  ])('handles malformed panel %j', panel => {
    render(
      <StringVisualizer
        frame={stringFrame(panel)}
      />
    );

    expect(
      screen.getByTestId('string-visualizer')
    ).toBeInTheDocument();
  });

  it('handles non-string text and pattern metadata', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: 42,
          pattern: { value: 'abc' },
        })}
      />
    );

    expect(screen.getByText('Empty text'))
      .toBeInTheDocument();
  });

  it.each([
    [-10, 0],
    [0, 0],
    [1.9, 1],
    [2, 2],
    [1000000000, 3],
    [Infinity, 0],
    [NaN, 0],
  ])('normalizes pattern alignment %s', (alignment, expected) => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: 'abc',
          pattern: 'a',
          alignment,
        })}
      />
    );

    expect(
      screen.getByText(
        new RegExp(
          `Alignment s = ${expected}$`
        )
      )
    ).toBeInTheDocument();
  });

  it('represents spaces visibly', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: 'a b',
          pattern: 'b',
        })}
      />
    );

    expect(screen.getByText('␣'))
      .toBeInTheDocument();
  });

  it('displays comparison mismatch metadata', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: 'abc',
          pattern: 'b',
          textIdx: 0,
          patternIdx: 0,
          equal: false,
          lastOperation: 'mismatch',
        })}
      />
    );

    expect(screen.getByText('≠'))
      .toBeInTheDocument();
  });

  it('displays successful comparison metadata', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: 'abc',
          pattern: 'a',
          textIdx: 0,
          equal: true,
        })}
      />
    );

    expect(screen.getByText('='))
      .toBeInTheDocument();
  });

  it('displays an empty match collection', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: 'abc',
          pattern: 'x',
          matches: [],
        })}
      />
    );

    expect(screen.getByText('None yet'))
      .toBeInTheDocument();
  });

  it('displays discovered matches', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: 'abcabc',
          pattern: 'abc',
          matches: [0, 3],
        })}
      />
    );

    expect(
      screen.getByText('Discovered match positions:')
    ).toBeInTheDocument();

    expect(screen.queryByText('None yet'))
      .toBeNull();
  });

  it('handles malformed Z display tokens', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          text: 'abc',
          pattern: 'a',
          z: [0, 1],
          displayTokens: 'invalid',
        }, 'prefix-z')}
      />
    );

    expect(
      screen.getByText(/Combined Sequence & Z-Array/)
    ).toBeInTheDocument();
  });

  it('displays a zero final result', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          result: 0,
        })}
      />
    );

    expect(
      screen.getByText('Final Result:')
        .parentElement
    ).toHaveTextContent('Final Result: 0');
  });

  it('displays a false final result', () => {
    render(
      <StringVisualizer
        frame={stringFrame({
          result: false,
        })}
      />
    );

    expect(
      screen.getByText('Final Result:')
        .parentElement
    ).toHaveTextContent('Final Result: false');
  });
});