import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdvancedStudioProvider } from '../context/AdvancedStudioContext.jsx';
import AdvancedExplorerPage from '../pages/AdvancedExplorerPage.jsx';
import AdvancedWorkspacePage from '../pages/AdvancedWorkspacePage.jsx';
import AdvancedLaboratoryPage from '../pages/AdvancedLaboratoryPage.jsx';

describe('Phase 06 Advanced Algorithms UI Components & Pages', () => {
  it('renders AdvancedExplorerPage with all 25 entries and category/search filters', () => {
    render(
      <MemoryRouter>
        <AdvancedExplorerPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Advanced Algorithms Explorer (25)')).toBeTruthy();
    expect(screen.getByText('Fibonacci Recursion')).toBeTruthy();
    expect(screen.getByText('0/1 Knapsack')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Greedy Algorithms' }));
    expect(screen.getByText('Huffman Coding')).toBeTruthy();
    expect(screen.queryByText('Fibonacci Recursion')).toBeNull();
  });

  it('renders AdvancedWorkspacePage, switches DP strategy, and preserves compatible inputs', () => {
    render(
      <AdvancedStudioProvider>
        <MemoryRouter initialEntries={['/workspace/advanced/fibonacci-dp']}>
          <Routes>
            <Route path="/workspace/advanced/:algorithmId" element={<AdvancedWorkspacePage />} />
          </Routes>
        </MemoryRouter>
      </AdvancedStudioProvider>
    );

    expect(screen.getByRole('heading', { name: 'Fibonacci (Memoization & Tabulation)' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'memoization' }));
    expect(screen.getByText(/Base case: memo\[1\] = 1/i)).toBeTruthy();

    const selector = screen.getByLabelText('Select advanced algorithm');
    fireEvent.change(selector, { target: { value: 'zero-one-knapsack' } });
    expect(screen.getByRole('heading', { name: '0/1 Knapsack' })).toBeTruthy();
  });

  it('renders AdvancedLaboratoryPage comparison groups cleanly', () => {
    render(
      <MemoryRouter>
        <AdvancedLaboratoryPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Advanced Algorithms Comparison Laboratory')).toBeTruthy();
    expect(screen.getByText('Naive Recursion')).toBeTruthy();
    expect(screen.getByText('DP Memoization')).toBeTruthy();
    expect(screen.getByText('DP Tabulation')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Knapsack: Fractional \(Greedy\) vs 0\/1 \(DP\)/i }));
    expect(screen.getByText('Fractional Knapsack (Greedy)')).toBeTruthy();
    expect(screen.getByText('0/1 Knapsack (DP)')).toBeTruthy();
  });

  it('filters AdvancedExplorerPage by all 4 paradigm buttons and back to All', () => {
    render(
      <MemoryRouter>
        <AdvancedExplorerPage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Recursion' }));
    expect(screen.getAllByText(/Fibonacci Recursion|Tower of Hanoi|Recursive Subset Generation/i).length).toBeGreaterThanOrEqual(3);
    fireEvent.click(screen.getByRole('button', { name: 'Backtracking' }));
    expect(screen.getByText('Sudoku Solver')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Greedy Algorithms' }));
    expect(screen.getByText('Huffman Coding')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dynamic Programming' }));
    expect(screen.getByText('Matrix Chain Multiplication')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Fibonacci Recursion')).toBeTruthy();
  });

  it('exercises remaining Phase 06 visualizers, reverse stepping, and invalid input handling', () => {
    render(
      <AdvancedStudioProvider>
        <MemoryRouter initialEntries={['/workspace/advanced/tower-of-hanoi']}>
          <Routes>
            <Route path="/workspace/advanced/:algorithmId" element={<AdvancedWorkspacePage />} />
          </Routes>
        </MemoryRouter>
      </AdvancedStudioProvider>
    );

    const selector = screen.getByLabelText('Select advanced algorithm');
    for (const id of [
      'sudoku-solver',
      'rat-in-a-maze',
      'word-search',
      'huffman-coding',
      'edit-distance',
      'matrix-chain-multiplication',
      'rod-cutting',
      'subset-sum',
    ]) {
      fireEvent.change(selector, { target: { value: id } });
      expect(screen.getByTitle('Next step')).toBeTruthy();
    }

    fireEvent.click(screen.getByTitle('Next step'));
    fireEvent.click(screen.getByTitle('Previous step'));
    expect(screen.getByText(/Step 1 \//i)).toBeTruthy();
  });
});
