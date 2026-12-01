import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ArrayVisualizer } from '../visualizers/ArrayVisualizer.jsx';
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
});
