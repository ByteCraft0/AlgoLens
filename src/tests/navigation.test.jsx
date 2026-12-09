import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App.jsx';

describe('Application Shell & Route Navigation', () => {
  it('renders AlgoLens application shell and Overview page by default for Guests', () => {
    vi.useFakeTimers();
    try {
      // Deterministic local evening time (19:30)
      vi.setSystemTime(new Date(2026, 11, 9, 19, 30, 0));
      window.location.hash = '#/';
      render(<App />);

      // Intentional time-aware guest greeting replaces static tagline on Overview
      expect(screen.getByRole('heading', { name: /^Good evening\.$/i })).toBeInTheDocument();
      expect(screen.getByText(/Your Instrument Bench/i)).toBeInTheDocument();

      // Curriculum navigation & starter recommendations remain intact
      expect(screen.getByText(/Curriculum Hubs \(10 Categories\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Phase 01\.4\.3: Quick Sort \(Hoare Partition\)/i)).toBeInTheDocument();

      // Regression check: Guest access to dashboard is non-blocking (no login redirect)
      expect(window.location.hash).toBe('#/');
      expect(screen.getByRole('link', { name: /^Sign in$/i })).toHaveAttribute(
        'href',
        '#/login?returnTo=%2F'
      );
      expect(screen.getByRole('link', { name: /Browse Library/i })).toHaveAttribute('href', '#/library');
    } finally {
      vi.useRealTimers();
    }
  });

  it('navigates to Roadmap page', async () => {
    window.location.hash = '#/roadmap';
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Learning Roadmap' })).toBeInTheDocument();
    expect(screen.getByText(/Structured Computer Science Curriculum/i)).toBeInTheDocument();
  });

  it('navigates to Arrays Workspace (Engine Demonstration)', async () => {
    window.location.hash = '#/workspace/arrays';
    render(<App />);

    expect(await screen.findByRole('heading', { name: /Engine Demonstration: Array Operations/i }, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByText(/Phase 00 Demonstration/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('navigates to Sorting Workspace (Bubble Sort)', async () => {
    window.location.hash = '#/workspace/sorting/bubble-sort';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Bubble Sort' }, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByText(/Sorting • Comparison Sorts/i)).toBeInTheDocument();
    expect(screen.getByText(/Educational Analysis & Concept Deep Dive: Bubble Sort/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('navigates to Sorting Workspace (Selection Sort)', async () => {
    window.location.hash = '#/workspace/sorting/selection-sort';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Selection Sort' })).toBeInTheDocument();
    expect(screen.getByText(/Sorting • Comparison Sorts/i)).toBeInTheDocument();
    expect(screen.getByText(/Educational Analysis & Concept Deep Dive: Selection Sort/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('navigates to Sorting Workspace (Insertion Sort)', async () => {
    window.location.hash = '#/workspace/sorting/insertion-sort';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Insertion Sort' })).toBeInTheDocument();
    expect(screen.getByText(/Sorting • Comparison Sorts/i)).toBeInTheDocument();
    expect(screen.getByTestId('insertion-temp-storage')).toBeInTheDocument();
    expect(screen.getByText(/Educational Analysis & Concept Deep Dive: Insertion Sort/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('navigates to Sorting Workspace (Merge Sort)', async () => {
    window.location.hash = '#/workspace/sorting/merge-sort';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Merge Sort' })).toBeInTheDocument();
    expect(screen.getByText(/Sorting • Divide & Conquer Sorts/i)).toBeInTheDocument();
    expect(screen.getByTestId('merge-subarray-bar')).toBeInTheDocument();
    expect(screen.getAllByTestId('recursion-tree-panel').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('call-stack-panel').length).toBeGreaterThan(0);
    expect(screen.getByText(/Educational Analysis & Concept Deep Dive: Merge Sort/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('navigates to Sorting Workspace (Quick Sort Lomuto)', async () => {
    window.location.hash = '#/workspace/sorting/quick-sort-lomuto';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Quick Sort (Lomuto Partition)' })).toBeInTheDocument();
    expect(screen.getByText(/Sorting • Divide & Conquer Sorts/i)).toBeInTheDocument();
    expect(screen.getByTestId('partition-subarray-bar')).toBeInTheDocument();
    expect(screen.getByTestId('partition-info-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('aux-arrays-idle')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('recursion-tree-panel').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('call-stack-panel').length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Educational Analysis & Concept Deep Dive: Quick Sort \(Lomuto Partition\)/i)
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('navigates to Sorting Workspace (Quick Sort Hoare)', async () => {
    window.location.hash = '#/workspace/sorting/quick-sort-hoare';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Quick Sort (Hoare Partition)' })).toBeInTheDocument();
    expect(screen.getByText(/Sorting • Divide & Conquer Sorts/i)).toBeInTheDocument();
    expect(screen.getByTestId('partition-subarray-bar')).toBeInTheDocument();
    expect(screen.getByTestId('partition-info-panel')).toBeInTheDocument();
    expect(screen.getByTestId('quicksort-comparison-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('aux-arrays-idle')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('recursion-tree-panel').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('call-stack-panel').length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Educational Analysis & Concept Deep Dive: Quick Sort \(Hoare Partition\)/i)
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Loading code presentation engine/i)).not.toBeInTheDocument();
    });
  });

  it('navigates to Recursion Studio at /workspace/recursion without dead links', async () => {
    window.location.hash = '#/workspace/recursion';
    render(<App />);

    expect((await screen.findAllByText(/Fibonacci Recursion/i)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Educational Module In Planned Curriculum/i)).not.toBeInTheDocument();
  });

  it('navigates to String Algorithms Explorer at /workspace/strings', async () => {
    window.location.hash = '#/workspace/strings';
    render(<App />);

    expect(await screen.findByRole('heading', { name: /String Algorithms Explorer/i })).toBeInTheDocument();
  });

  it('navigates to Complexity Reference page', async () => {
    window.location.hash = '#/complexity';
    render(<App />);

    expect(screen.getByRole('heading', { name: /Asymptotic Complexity & Notation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Big O Notation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Big Omega Notation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Big Theta Notation/i })).toBeInTheDocument();
  });

  it('navigates to Learning Progress page', async () => {
    window.location.hash = '#/progress';
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Learning Progress' })).toBeInTheDocument();
  });

  it('navigates to About page', async () => {
    window.location.hash = '#/about';
    render(<App />);

    expect(screen.getByRole('heading', { name: /Visualize\. Understand\. Implement\./i })).toBeInTheDocument();
    expect(screen.getByText(/Educational Philosophy/i)).toBeInTheDocument();
  });
});
