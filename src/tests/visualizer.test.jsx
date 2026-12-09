import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ArrayVisualizer, buildUniqueIdentityKeys } from '../visualizers/ArrayVisualizer.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';

function renderWithSettings(ui) {
  return render(<SettingsProvider>{ui}</SettingsProvider>);
}

describe('ArrayVisualizer (SVG Canvas)', () => {
  it('renders standard array of numbers with bars and labels', () => {
    const data = [10, 20, 30];
    const { container } = renderWithSettings(
      <ArrayVisualizer state={data} />
    );

    // Check SVG canvas is present
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();

    // Check numeric labels are rendered
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();

    // Check index labels are rendered
    expect(screen.getByText('[0]')).toBeInTheDocument();
    expect(screen.getByText('[1]')).toBeInTheDocument();
    expect(screen.getByText('[2]')).toBeInTheDocument();
  });

  it('renders empty state properly when array is empty', () => {
    renderWithSettings(<ArrayVisualizer state={[]} />);
    expect(screen.getByText('No Data in Array')).toBeInTheDocument();
  });

  it('handles negative, zero, and positive values properly', () => {
    const mixed = [-50, 0, 75];
    const { container } = renderWithSettings(
      <ArrayVisualizer state={mixed} />
    );

    expect(screen.getByText('-50')).toBeInTheDocument();
    expect(screen.getAllByText('0').length).toBeGreaterThan(0);
    expect(screen.getByText('75')).toBeInTheDocument();

    // SVG baseline should exist
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('renders accessible symbols beyond color for comparison, swap, and finalized states', () => {
    const data = [15, 25, 35, 45];
    renderWithSettings(
      <ArrayVisualizer
        state={data}
        activeIds={[0]}
        comparisonIds={[1]}
        modifiedIds={[2]}
        finalizedIds={[3]}
      />
    );

    // Active inspection symbol: ●
    expect(screen.getAllByText('●').length).toBeGreaterThan(0);
    // Comparison symbol: ?
    expect(screen.getAllByText('?').length).toBeGreaterThan(0);
    // Swap/modify symbol: ⇄
    expect(screen.getAllByText('⇄').length).toBeGreaterThan(0);
    // Finalized symbol: ✓
    expect(screen.getAllByText('✓').length).toBeGreaterThan(0);
  });

  it('renders visualization legend with key elements', () => {
    renderWithSettings(<ArrayVisualizer state={[10, 20]} />);
    expect(screen.getByText('Unsorted')).toBeInTheDocument();
    expect(screen.getByText(/Inspected/i)).toBeInTheDocument();
    expect(screen.getByText(/Candidate/i)).toBeInTheDocument();
    expect(screen.getByText('Comparing')).toBeInTheDocument();
    expect(screen.getByText('Swap / Modify')).toBeInTheDocument();
    expect(screen.getByText('Finalized')).toBeInTheDocument();
  });

  it('renders Insertion Sort temporary key storage, dashed logical hole, and shifted elements cleanly', () => {
    const metadata = {
      elementTags: ['', 'A', 'B', 'A', 'B'],
      insertion: {
        keyValue: 2,
        keyTag: 'B',
        keyOriginIndex: 4,
        compareIndex: 2,
        insertionIndex: 3,
        holeIndex: 3,
        sortedPrefixEnd: 3,
        shiftedFromIndex: 3,
        shiftedToIndex: 4,
        phase: 'shift',
      },
    };

    renderWithSettings(
      <ArrayVisualizer
        state={[1, 2, 4, 4, 4]}
        modifiedIds={[4]}
        finalizedIds={[0, 1, 2, 3]}
        operationType="shift"
        metadata={metadata}
      />
    );

    expect(screen.getByTestId('insertion-temp-storage')).toBeInTheDocument();
    expect(screen.getByTestId('extracted-key-value')).toHaveTextContent('2B');
    expect(screen.getByTestId('logical-hole-badge')).toHaveTextContent('Hole: [3]');
    expect(screen.getByTestId('hole-slot-3')).toBeInTheDocument();
    expect(screen.getByText('HOLE')).toBeInTheDocument();
    expect(screen.getByText('Shifted Right')).toBeInTheDocument();
    expect(screen.getByText('Logical Hole')).toBeInTheDocument();
    // Duplicate numeric value 4 at hole index 3 is NOT duplicated as a solid bar; shifted bar at [4] has tag
    expect(screen.getByTestId('identity-tag-4')).toHaveTextContent('B');
  });

  it('renders negative values with logical hole and respects reduced-motion preference', () => {
    localStorage.setItem(
      'algolens_settings_v1',
      JSON.stringify({
        reducedMotion: true,
        showLabels: true,
        showIndices: true,
      })
    );

    renderWithSettings(
      <ArrayVisualizer
        state={[-10, -5, 12]}
        finalizedIds={[0]}
        operationType="read"
        metadata={{
          insertion: {
            keyValue: -5,
            keyTag: '',
            keyOriginIndex: 1,
            compareIndex: null,
            insertionIndex: 1,
            holeIndex: 1,
            sortedPrefixEnd: 0,
            phase: 'extract',
          },
        }}
      />
    );

    expect(document.documentElement.classList.contains('reduced-motion')).toBe(true);
    expect(screen.getByTestId('hole-slot-1')).toBeInTheDocument();
    expect(screen.getByTestId('extracted-key-value')).toHaveTextContent('-5');
    localStorage.removeItem('algolens_settings_v1');
    document.documentElement.classList.remove('reduced-motion');
  });

  it('produces unique React identity keys during duplicate Insertion Sort shifts, logical holes, and mode morphing', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      // Case 1: Synthetic duplicate tag snapshot (two non-hole items with value 4 and tag B)
      const keys = buildUniqueIdentityKeys([1, 2, 4, 4, 4], ['', 'A', 'B', 'A', 'B'], 3);
      expect(new Set(keys).size).toBe(5);
      expect(keys[3]).toBe('hole-3');
      expect(keys[2]).toBe('tag-4-B');
      expect(keys[4]).toBe('tag-4-B-occ-1');

      // Case 2: Real Insertion Sort shift where hole retains old tag copy without colliding
      const shiftKeysBefore = buildUniqueIdentityKeys([1, 2, 4, 4, 2], ['', 'A', 'A', 'B', 'B'], 4);
      const shiftKeysAfter = buildUniqueIdentityKeys([1, 2, 4, 4, 4], ['', 'A', 'A', 'B', 'B'], 3);
      expect(new Set(shiftKeysBefore).size).toBe(5);
      expect(new Set(shiftKeysAfter).size).toBe(5);
      expect(shiftKeysBefore[3]).toBe('tag-4-B');
      expect(shiftKeysAfter[4]).toBe('tag-4-B');
      expect(shiftKeysAfter[3]).toBe('hole-3');

      const { rerender } = renderWithSettings(
        <ArrayVisualizer
          state={[1, 2, 4, 4, 4]}
          modifiedIds={[4]}
          finalizedIds={[0, 1, 2, 3]}
          operationType="shift"
          displayMode="bars"
          metadata={{
            elementTags: ['', 'A', 'B', 'A', 'B'],
            insertion: {
              keyValue: 2,
              keyTag: 'B',
              keyOriginIndex: 4,
              compareIndex: 2,
              insertionIndex: 3,
              holeIndex: 3,
              sortedPrefixEnd: 3,
              shiftedFromIndex: 3,
              shiftedToIndex: 4,
              phase: 'shift',
            },
          }}
        />
      );

      rerender(
        <SettingsProvider>
          <ArrayVisualizer
            state={[1, 2, 4, 4, 4]}
            modifiedIds={[4]}
            finalizedIds={[0, 1, 2, 3]}
            operationType="shift"
            displayMode="cells"
            metadata={{
              elementTags: ['', 'A', 'B', 'A', 'B'],
              insertion: {
                keyValue: 2,
                keyTag: 'B',
                keyOriginIndex: 4,
                compareIndex: 2,
                insertionIndex: 3,
                holeIndex: 3,
                sortedPrefixEnd: 3,
                shiftedFromIndex: 3,
                shiftedToIndex: 4,
                phase: 'shift',
              },
            }}
          />
        </SettingsProvider>
      );

      const duplicateKeyCalls = errorSpy.mock.calls.filter((call) =>
        call.some((arg) => typeof arg === 'string' && arg.includes('Encountered two children with the same key'))
      );
      expect(duplicateKeyCalls).toEqual([]);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
