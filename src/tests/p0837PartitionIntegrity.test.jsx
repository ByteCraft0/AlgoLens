import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';

import {
  PartitionInfoPanel,
} from '../visualizers/PartitionInfoPanel.jsx';

function partition(overrides = {}) {
  return {
    scheme: 'lomuto',
    low: 0,
    high: 5,
    i: 1,
    j: 3,
    pivotValue: 4,
    pivotOriginIndex: 5,
    pivotCurrentIndex: 5,
    order: 'asc',
    ...overrides,
  };
}

describe('Batch 4 - Partition telemetry integrity', () => {
  it('renders nothing when partition is absent', () => {
    const view = render(
      <PartitionInfoPanel partition={null} />
    );

    expect(view.container.firstChild).toBeNull();
  });

  it.each([
    ['pivot-select', 'Pivot Selected'],
    ['pivot-capture', 'Pivot Captured'],
    ['init-pointers', 'Init Pointers'],
    ['compare', 'Comparing'],
    ['left-compare', 'Left Compare (i)'],
    ['right-compare', 'Right Compare (j)'],
    ['advance-i', 'Advance i'],
    ['advance-j', 'Advance j'],
    ['crossing-check', 'Crossing Check'],
    ['swap-prep', 'Swap Prep'],
    ['swap', 'Swapping'],
    ['final-pivot-swap', 'Final Pivot Placement'],
    ['partition-return', 'Partition Returned'],
    ['base-case', 'Base Case'],
    ['left-branch', 'Recurse Left'],
    ['right-branch', 'Recurse Right'],
    ['complete', 'Complete'],
    ['entry', 'Entering'],
    ['unknown-stage', 'Idle'],
  ])('describes stage %s correctly', (stage, expected) => {
    render(
      <PartitionInfoPanel
        partition={partition({ stage })}
      />
    );

    expect(
      screen.getByTestId('partition-stage-badge')
    ).toHaveTextContent(expected);
  });

  it.each([
    { low: null, high: 5 },
    { low: 0, high: undefined },
    { low: -1, high: 5 },
    { low: 5, high: 2 },
    { low: 0.5, high: 5 },
    { low: 0, high: Infinity },
  ])('does not display invalid range %j', bounds => {
    render(
      <PartitionInfoPanel
        partition={partition(bounds)}
      />
    );

    expect(
      screen.queryByTestId('partition-bounds-badge')
    ).toBeNull();
  });

  it('preserves zero as a valid pivot and index', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          pivotValue: 0,
          pivotOriginIndex: 0,
          pivotCurrentIndex: 0,
          partitionIndex: 0,
        })}
      />
    );

    expect(
      screen.getByTestId('partition-pivot-value')
    ).toHaveTextContent('0');

    expect(
      screen.getByTestId('partition-return-pi')
    ).toHaveTextContent('pi = 0');
  });

  it('describes ascending Lomuto invariants', () => {
    render(
      <PartitionInfoPanel partition={partition()} />
    );

    expect(
      screen.getByText('[low..i]: ≤ pivot')
    ).toBeInTheDocument();

    expect(
      screen.getByText('[i+1..j-1]: > pivot')
    ).toBeInTheDocument();
  });

  it('describes descending Lomuto invariants', () => {
    render(
      <PartitionInfoPanel
        partition={partition({ order: 'desc' })}
      />
    );

    expect(
      screen.getByText('[low..i]: ≥ pivot')
    ).toBeInTheDocument();

    expect(
      screen.getByText('[i+1..j-1]: < pivot')
    ).toBeInTheDocument();
  });

  it('reports empty initial Lomuto boundary', () => {
    render(
      <PartitionInfoPanel
        partition={partition({ i: -1 })}
      />
    );

    expect(
      screen.getByText('[0..-1] empty')
    ).toBeInTheDocument();
  });

  it('describes a completed scan', () => {
    render(
      <PartitionInfoPanel
        partition={partition({ j: 5 })}
      />
    );

    expect(
      screen.getByText('Scan complete')
    ).toBeInTheDocument();
  });

  it('reports uninitialized pointers', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          i: null,
          j: null,
        })}
      />
    );

    expect(
      screen.getByText('Not initialized')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Not started')
    ).toBeInTheDocument();
  });

  it('reports self-swap without movement', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          stage: 'swap',
          activeSwap: {
            leftIndex: 1,
            rightIndex: 1,
            isSelfSwap: true,
          },
        })}
      />
    );

    expect(
      screen.getByTestId('partition-stage-badge')
    ).toHaveTextContent('Self-Swap');

    expect(
      screen.getByTestId('partition-swap-detail')
    ).toHaveTextContent('no movement');
  });

  it('reports final pivot placement', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          activeSwap: {
            leftIndex: 2,
            rightIndex: 5,
            leftValue: 7,
            rightValue: 4,
            isFinalPlacement: true,
          },
        })}
      />
    );

    expect(
      screen.getByTestId('partition-swap-detail')
    ).toHaveTextContent('Final Pivot Placement');
  });

  it.each([
    [true, 'TRUE → i++ & swap'],
    [false, 'FALSE → > pivot'],
  ])('describes Lomuto comparison %s', (satisfied, text) => {
    render(
      <PartitionInfoPanel
        partition={partition({
          comparison: {
            index: 3,
            value: 2,
            operator: '<=',
            satisfied,
          },
        })}
      />
    );

    expect(
      screen.getByTestId('partition-comparison-detail')
    ).toHaveTextContent(text);
  });

  it('distinguishes Hoare boundaries from finalized pivots', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'hoare',
          partitionIndex: 2,
          stage: 'partition-return',
        })}
      />
    );

    expect(
      screen.getByTestId('partition-stage-badge')
    ).toHaveTextContent('Boundary Returned');

    expect(
      screen.getByTestId('partition-return-pi')
    ).toHaveTextContent('bound = 2');

    expect(
      screen.getByTestId('partition-recursive-splits')
    ).toHaveTextContent('L [0..2] • R [3..5]');

    expect(
      screen.getByText(
        'j = split boundary (not finalized pivot)'
      )
    ).toBeInTheDocument();
  });

  it('reports descending Hoare invariants', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'hoare',
          order: 'desc',
        })}
      />
    );

    expect(
      screen.getByText('[low..j]: ≥ pivot')
    ).toBeInTheDocument();

    expect(
      screen.getByText('[j+1..high]: ≤ pivot')
    ).toBeInTheDocument();
  });

  it.each([
    ['left', 'Scan → (Left)'],
    ['right', '← Scan (Right)'],
    ['crossing', 'Crossing Check'],
    ['swap', 'Swap (i < j)'],
  ])('describes Hoare scan direction %s', (direction, expected) => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'hoare',
          scanDirection: direction,
        })}
      />
    );

    expect(
      screen.getByTestId('hoare-panel-scan-direction')
    ).toHaveTextContent(expected);
  });

  it.each([
    [true, 'TRUE → return j=2'],
    [false, 'FALSE → swap'],
  ])('describes Hoare crossing result %s', (crossed, expected) => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'hoare',
          crossingCheck: {
            i: crossed ? 3 : 1,
            j: 2,
            crossed,
          },
        })}
      />
    );

    expect(
      screen.getByTestId('hoare-crossing-detail')
    ).toHaveTextContent(expected);
  });

  it.each([
    [true, 'left', 'TRUE → continue scan'],
    [false, 'left', 'FALSE → stop i'],
    [false, 'right', 'FALSE → stop j'],
  ])('describes Hoare comparison %s %s', (satisfied, side, expected) => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'hoare',
          comparison: {
            index: 1,
            value: 3,
            operator: '<',
            satisfied,
            side,
          },
        })}
      />
    );

    expect(
      screen.getByTestId('partition-comparison-detail')
    ).toHaveTextContent(expected);
  });

  it.each([
    ['asc', '< piv: [0..1]', '> piv: [5..5]'],
    ['desc', '> piv: [0..1]', '< piv: [5..5]'],
  ])('describes three-way %s regions consistently', (order, left, right) => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'three-way',
          order,
          lt: 2,
          i: 3,
          gt: 4,
        })}
      />
    );

    const panel = within(
      screen.getByTestId('partition-info-panel')
    );

    expect(
      panel.getByText(left)
    ).toBeInTheDocument();

    expect(
      panel.getByText(right)
    ).toBeInTheDocument();

    expect(
      panel.getByText('Confirmed Equal Region')
    ).toBeInTheDocument();

    expect(
      panel.getByTestId('partition-return-pi')
    ).toHaveTextContent('[2..2]');
  });

  it('does not display a Lomuto return formula for three-way partition', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'three-way',
          lt: 1,
          gt: 4,
        })}
      />
    );

    expect(
      screen.queryByText('Returned as i + 1')
    ).toBeNull();

    expect(
      screen.getByText(
        'Equal region finalized when i > gt'
      )
    ).toBeInTheDocument();
  });

  it('reports completed Hoare processing without pivot placement claims', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'hoare',
          low: null,
          high: null,
          stage: 'complete',
        })}
      />
    );

    expect(
      screen.getByText(/All subarrays resolved in-place via Hoare/)
    ).toBeInTheDocument();
  });

  it('reports finalized Lomuto pivots', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          low: null,
          high: null,
          stage: 'complete',
          finalizedPivotIndices: [1, 3],
        })}
      />
    );

    expect(
      screen.getByText(/2 pivots placed/)
    ).toBeInTheDocument();

    expect(
      screen.getByText('Pivots: [1, 3]')
    ).toBeInTheDocument();
  });

  it('displays the frame invariant explanation', () => {
    render(
      <PartitionInfoPanel
        partition={partition({
          invariantNote: 'Partition invariant preserved.',
        })}
      />
    );

    expect(
      screen.getByTestId('partition-invariant-note')
    ).toHaveTextContent('Partition invariant preserved.');
  });
});

describe('Three-way partition confirmed-region semantics', () => {
  it.each([
    [2, 'Empty'],
    [3, '[2..2]'],
    [4, '[2..3]'],
    [5, '[2..4]'],
  ])('reports the confirmed region at i=%s', (i, expected) => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'three-way',
          low: 0,
          high: 5,
          lt: 2,
          gt: 4,
          i,
        })}
      />
    );

    expect(
      screen.getByTestId('partition-return-pi')
    ).toHaveTextContent(expected);
  });

  it.each([
    null,
    undefined,
    NaN,
    1.5,
    8,
  ])('does not fabricate a region for invalid i=%s', i => {
    render(
      <PartitionInfoPanel
        partition={partition({
          scheme: 'three-way',
          lt: 2,
          gt: 4,
          i,
        })}
      />
    );

    expect(
      screen.getByTestId('partition-return-pi')
    ).toHaveTextContent('Pending');
  });

  it.each([true, false])(
    'does not report Lomuto actions for comparison %s',
    satisfied => {
      render(
        <PartitionInfoPanel
          partition={partition({
            scheme: 'three-way',
            lt: 2,
            gt: 4,
            i: 3,
            comparison: {
              index: 3,
              value: 2,
              operator: '<',
              satisfied,
            },
          })}
        />
      );

      const detail = screen.getByTestId(
        'partition-comparison-detail'
      );

      expect(detail).toHaveTextContent(
        satisfied ? 'TRUE' : 'FALSE'
      );

      expect(detail).not.toHaveTextContent(
        'i++ & swap'
      );
    }
  );
});
