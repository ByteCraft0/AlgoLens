import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App.jsx';
import {
  enableMockAuthSession,
  enableMockUnauthenticatedAuth,
  cleanupMockAuthSession,
} from './helpers/mockAuthSession.js';

describe('Application Shell & Route Navigation', () => {
  beforeEach(() => {
    enableMockAuthSession({ displayName: 'Aditya' });
  });

  afterEach(() => {
    cleanupMockAuthSession();
  });

  it('redirects unauthenticated users to Login and renders authenticated Dashboard after session initialization', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      // 1. Configured but unauthenticated root redirects cleanly to /login
      enableMockUnauthenticatedAuth();
      window.location.hash = '#/';
      const unauth = render(<App />);
      expect(
        await screen.findByRole('heading', { name: /Sign in to AlgoLens/i })
      ).toBeInTheDocument();
      unauth.unmount();

      // 2. Authenticated session renders Personal Dashboard at /dashboard
      enableMockAuthSession({ displayName: 'Aditya' });
      vi.setSystemTime(new Date(2026, 11, 9, 19, 30, 0));
      window.location.hash = '#/';
      render(<App />);

      expect(
        await screen.findByRole('heading', { name: /Good evening, Aditya\./i })
      ).toBeInTheDocument();
      expect(screen.getByText(/Your Instrument Bench/i)).toBeInTheDocument();
      expect(screen.getByTestId('continue-learning-card')).toBeInTheDocument();
      expect(screen.getByTestId('monthly-activity-calendar')).toBeInTheDocument();
      expect(
        screen.getAllByRole('link', { name: /Explore Algorithms/i }).length
      ).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('navigates to Roadmap page', async () => {
    window.location.hash = '#/roadmap';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Learning Roadmap' })).toBeInTheDocument();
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
    expect(await screen.findByTestId('insertion-temp-storage')).toBeInTheDocument();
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
    expect(await screen.findByTestId('merge-subarray-bar')).toBeInTheDocument();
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
    expect(await screen.findByTestId('partition-subarray-bar')).toBeInTheDocument();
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
    expect(await screen.findByTestId('partition-subarray-bar')).toBeInTheDocument();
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

    expect(await screen.findByRole('heading', { name: /Asymptotic Complexity & Notation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Big O Notation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Big Omega Notation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Big Theta Notation/i })).toBeInTheDocument();
  });

  it('navigates to Learning Progress page', async () => {
    window.location.hash = '#/progress';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'My Learning' })).toBeInTheDocument();
  });

  it('navigates to About page', async () => {
    window.location.hash = '#/about';
    render(<App />);

    expect(await screen.findByRole('heading', { name: /Visualize\. Understand\. Implement\./i })).toBeInTheDocument();
    expect(screen.getByText(/Educational Philosophy/i)).toBeInTheDocument();
  });
});
