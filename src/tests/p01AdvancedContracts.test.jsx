import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ADVANCED_INDEX } from '../algorithms/advanced/advancedIndex.js';
import {
  AdvancedAlgorithmId,
  COMPATIBLE_INPUT_GROUPS,
  DEFAULT_ADVANCED_INPUTS,
} from '../algorithms/advanced/contracts.js';
import { runAdvancedAlgorithm } from '../algorithms/advanced/operations.js';
import { AdvancedInputConfigPanel } from '../components/workspace/AdvancedInputConfigPanel.jsx';
import AdvancedWorkspacePage from '../pages/AdvancedWorkspacePage.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { AdvancedStudioProvider } from '../context/AdvancedStudioContext.jsx';

describe('P01 Advanced Algorithms Structured Input Contracts (All 25)', () => {
  beforeEach(() => {
    localStorage.setItem('algolens_inspector_prefs_v1', JSON.stringify({ width: 380, collapsed: false }));
  });
  afterEach(() => {
    localStorage.clear();
  });
  it.each(ADVANCED_INDEX.map((entry) => [entry.id, entry.name]))(
    'executes %s cleanly with defaults and syncs structured UI + raw JSON editor',
    (algId) => {
      const defInput = DEFAULT_ADVANCED_INPUTS[algId];
      expect(defInput).toBeDefined();

      const res = runAdvancedAlgorithm(algId, defInput);
      expect(res.valid).toBe(true);
      expect(Array.isArray(res.frames)).toBe(true);
      expect(res.frames.length).toBeGreaterThan(0);

      const onApply = vi.fn();
      const onReset = vi.fn();
      const { unmount } = render(
        <AdvancedInputConfigPanel
          algorithmId={algId}
          value={defInput}
          error={null}
          onApply={onApply}
          onReset={onReset}
        />
      );

      // Structured apply preserves valid contract shape
      fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));
      expect(onApply).toHaveBeenCalledTimes(1);
      const applied = onApply.mock.calls[0][0];
      expect(runAdvancedAlgorithm(algId, applied).valid).toBe(true);

      // Optional JSON toggle opens synchronized JSON matching value
      fireEvent.click(screen.getByRole('button', { name: /Edit Raw JSON/i }));
      const jsonTextarea = screen.getByLabelText('Algorithm input JSON');
      expect(JSON.parse(jsonTextarea.value)).toEqual(applied);

      // Invalid JSON fails safely with error message without calling onApply again
      fireEvent.change(jsonTextarea, { target: { value: '{broken json' } });
      fireEvent.click(screen.getByRole('button', { name: /Apply JSON Input/i }));
      expect(screen.getByText(/Invalid JSON input format/i)).toBeInTheDocument();
      expect(onApply).toHaveBeenCalledTimes(1);

      // Reset action propagates cleanly
      fireEvent.click(screen.getByRole('button', { name: /Reset Default/i }));
      expect(onReset).toHaveBeenCalledTimes(1);
      unmount();
    }
  );

  it('validates custom scalar, boundary, and list errors across structured forms', () => {
    const onApply = vi.fn();

    // Fib Recursion boundary: n = 1 valid, n = 99 invalid via engine
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.FIB_RECURSION, { n: 1 }).valid).toBe(true);
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.FIB_RECURSION, { n: 99 }).valid).toBe(false);

    const { rerender } = render(
      <AdvancedInputConfigPanel
        algorithmId={AdvancedAlgorithmId.COMBINATION_SUM}
        value={DEFAULT_ADVANCED_INPUTS[AdvancedAlgorithmId.COMBINATION_SUM]}
        error={null}
        onApply={onApply}
        onReset={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText(/Positive Candidates/i), {
      target: { value: '2, bad, 7' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));
    expect(screen.getByText(/Candidates must be valid numbers/i)).toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();

    // Valid structured edit on Jump Game
    rerender(
      <AdvancedInputConfigPanel
        algorithmId={AdvancedAlgorithmId.JUMP_GAME}
        value={DEFAULT_ADVANCED_INPUTS[AdvancedAlgorithmId.JUMP_GAME]}
        error={null}
        onApply={onApply}
        onReset={vi.fn()}
      />
    );
    fireEvent.change(screen.getByLabelText(/Max Jump Lengths/i), {
      target: { value: '3, 2, 1, 0, 4' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));
    expect(onApply).toHaveBeenCalledWith({ nums: [3, 2, 1, 0, 4] });
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.JUMP_GAME, { nums: [3, 2, 1, 0, 4] }).summary.reachable).toBe(false);
  });

  it('supports interactive Add/Remove table rows for Activities, Knapsack, Jobs, and Huffman', () => {
    const tableAlgs = [
      { id: AdvancedAlgorithmId.ACTIVITY_SELECTION, addLabel: 'Add Activity', key: 'activities' },
      { id: AdvancedAlgorithmId.FRACTIONAL_KNAPSACK, addLabel: 'Add Item', key: 'items' },
      { id: AdvancedAlgorithmId.ZERO_ONE_KNAPSACK, addLabel: 'Add Item', key: 'items' },
      { id: AdvancedAlgorithmId.JOB_SEQUENCING, addLabel: 'Add Job', key: 'jobs' },
      { id: AdvancedAlgorithmId.HUFFMAN_CODING, addLabel: 'Add Symbol', key: 'frequencies' },
    ];

    for (const cfg of tableAlgs) {
      const onApply = vi.fn();
      const def = DEFAULT_ADVANCED_INPUTS[cfg.id];
      const baseLen = def[cfg.key].length;

      const { unmount } = render(
        <AdvancedInputConfigPanel
          algorithmId={cfg.id}
          value={def}
          error={null}
          onApply={onApply}
          onReset={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: cfg.addLabel }));
      fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));
      expect(onApply.mock.calls[0][0][cfg.key]).toHaveLength(baseLen + 1);

      const removeBtns = screen.getAllByRole('button', { name: /Remove row/i });
      fireEvent.click(removeBtns[removeBtns.length - 1]);
      fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));
      expect(onApply.mock.calls[1][0][cfg.key]).toHaveLength(baseLen);
      unmount();
    }
  });

  it('supports graphical Board, Maze, and Word Search grid editing plus JSON sync', () => {
    const onApply = vi.fn();

    // Rat in a Maze interactive cell toggle
    const { rerender } = render(
      <AdvancedInputConfigPanel
        algorithmId={AdvancedAlgorithmId.RAT_IN_A_MAZE}
        value={DEFAULT_ADVANCED_INPUTS[AdvancedAlgorithmId.RAT_IN_A_MAZE]}
        error={null}
        onApply={onApply}
        onReset={vi.fn()}
      />
    );
    const startCell = screen.getByRole('button', { name: 'S' });
    expect(startCell).toBeDisabled();
    const zeroButtons = screen.getAllByRole('button', { name: '0' });
    fireEvent.click(zeroButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));
    expect(onApply).toHaveBeenCalledTimes(1);

    // Sudoku grid digit update
    onApply.mockClear();
    rerender(
      <AdvancedInputConfigPanel
        algorithmId={AdvancedAlgorithmId.SUDOKU_SOLVER}
        value={DEFAULT_ADVANCED_INPUTS[AdvancedAlgorithmId.SUDOKU_SOLVER]}
        error={null}
        onApply={onApply}
        onReset={vi.fn()}
      />
    );
    const r0c2 = screen.getByLabelText('Sudoku row 1 col 3');
    fireEvent.change(r0c2, { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));
    expect(onApply.mock.calls[0][0].board[0][2]).toBe(4);

    // Word Search grid & word edit
    onApply.mockClear();
    rerender(
      <AdvancedInputConfigPanel
        algorithmId={AdvancedAlgorithmId.WORD_SEARCH}
        value={DEFAULT_ADVANCED_INPUTS[AdvancedAlgorithmId.WORD_SEARCH]}
        error={null}
        onApply={onApply}
        onReset={vi.fn()}
      />
    );
    fireEvent.change(screen.getByLabelText(/Target Word/i), { target: { value: 'see' } });
    fireEvent.change(screen.getByLabelText(/Character Grid/i), { target: { value: 'AB\nSE\nEE' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));
    expect(onApply).toHaveBeenCalledWith({
      word: 'SEE',
      grid: [
        ['A', 'B'],
        ['S', 'E'],
        ['E', 'E'],
      ],
    });
  });

  it('preserves compatible inputs and reports invalid rejection inside AdvancedWorkspacePage across algorithm switches', () => {
    expect(COMPATIBLE_INPUT_GROUPS[AdvancedAlgorithmId.LCS]).toBe('two-strings');
    expect(COMPATIBLE_INPUT_GROUPS[AdvancedAlgorithmId.EDIT_DISTANCE]).toBe('two-strings');

    render(
      <ThemeProvider>
        <SettingsProvider>
          <AdvancedStudioProvider>
            <MemoryRouter initialEntries={['/workspace/advanced/longest-common-subsequence']}>
              <Routes>
                <Route path="/workspace/advanced/:algorithmId" element={<AdvancedWorkspacePage />} />
              </Routes>
            </MemoryRouter>
          </AdvancedStudioProvider>
        </SettingsProvider>
      </ThemeProvider>
    );

    fireEvent.change(screen.getByLabelText(/First String/i), { target: { value: 'HORSE' } });
    fireEvent.change(screen.getByLabelText(/Second String/i), { target: { value: 'ROS' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply Input & Re-run/i }));

    // Switch to compatible Edit Distance
    fireEvent.change(screen.getByLabelText('Select advanced algorithm'), {
      target: { value: AdvancedAlgorithmId.EDIT_DISTANCE },
    });
    expect(screen.getByLabelText(/First String/i)).toHaveValue('HORSE');
    expect(screen.getByLabelText(/Second String/i)).toHaveValue('ROS');

    expect(screen.getByText(/Preserved both input strings/i)).toBeInTheDocument();

    // Exceeding MAX_STRING_LEN via raw JSON displays validation error cleanly without crashing
    fireEvent.click(screen.getByRole('button', { name: /Edit Raw JSON/i }));
    fireEvent.change(screen.getByLabelText('Algorithm input JSON'), {
      target: { value: JSON.stringify({ strA: 'A'.repeat(25), strB: 'ROS' }) },
    });
    fireEvent.click(screen.getByRole('button', { name: /Apply JSON Input/i }));
    expect(document.body.querySelector('.text-rose-400')).not.toBeNull();
  });
});
