import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App.jsx';

describe('Application Shell & Route Navigation', () => {
  it('renders AlgoLens application shell and Overview page by default', () => {
    window.location.hash = '#/';
    render(<App />);

    expect(screen.getByRole('heading', { name: /Visualize\. Understand\. Implement\./i })).toBeInTheDocument();
    expect(screen.getByText(/Phase 00: Architecture & Engine Verification/i)).toBeInTheDocument();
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

    expect(screen.getByRole('heading', { name: /Engine Demonstration: Array Operations/i })).toBeInTheDocument();
    expect(screen.getByText(/Phase 00 Demonstration/i)).toBeInTheDocument();
  });

  it('navigates to Planned Modules (e.g. Sorting) and displays coming soon notice without dead links', async () => {
    window.location.hash = '#/workspace/sorting';
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Sorting Algorithms' })).toBeInTheDocument();
    expect(screen.getByText(/Educational Module In Planned Curriculum/i)).toBeInTheDocument();
    expect(screen.getByText('Bubble Sort')).toBeInTheDocument();
    expect(screen.getByText('Quick Sort')).toBeInTheDocument();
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
