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
});
