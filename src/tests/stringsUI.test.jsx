import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { StringExplorerPage } from '../pages/StringExplorerPage.jsx';
import { StringWorkspacePage } from '../pages/StringWorkspacePage.jsx';
import { StringLaboratoryPage } from '../pages/StringLaboratoryPage.jsx';
import { STRING_CATALOGUE } from '../algorithms/strings/catalogue.js';

function renderWithProviders(ui, initialEntries = ['/workspace/strings/explorer']) {
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </SettingsProvider>
    </ThemeProvider>
  );
}

describe('Phase 02.4 String Explorer, Workspaces, Visualizer & Laboratory UI', () => {
  it('renders String Explorer with search, category filter, technique filter, reset, and empty state', () => {
    renderWithProviders(<StringExplorerPage />);
    expect(screen.getByRole('heading', { name: /String Algorithms Explorer/i })).toBeInTheDocument();
    expect(screen.getByTestId('string-explorer-count')).toHaveTextContent('Showing 15 of 15 algorithms');

    // Search filter
    const searchInput = screen.getByTestId('string-explorer-search');
    fireEvent.change(searchInput, { target: { value: 'Manacher' } });
    expect(screen.getByTestId('string-explorer-count')).toHaveTextContent('Showing 1 of 15 algorithms');
    expect(screen.getByTestId('string-card-manachers-algorithm')).toBeInTheDocument();

    // Empty state
    fireEvent.change(searchInput, { target: { value: 'zzzz-nonexistent' } });
    expect(screen.getByTestId('string-explorer-empty')).toBeInTheDocument();

    // Reset filters
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByTestId('string-explorer-count')).toHaveTextContent('Showing 15 of 15 algorithms');

    // Category filter
    fireEvent.change(screen.getByTestId('string-explorer-category'), {
      target: { value: 'Pattern Matching' },
    });
    expect(screen.getByTestId('string-explorer-count')).toHaveTextContent('Showing 7 of 15 algorithms');
  });

  it.each([
    ['knuth-morris-pratt', /Knuth–Morris–Pratt/i, /LPS Prefix Table/i],
    ['rabin-karp', /Rabin–Karp/i, /Pattern Hash/i],
    ['z-algorithm', /Z Algorithm/i, /Active Z-Box/i],
    ['boyer-moore', /Boyer–Moore/i, /Good-Suffix Shift Table/i],
    ['finite-automaton-pattern-matching', /Finite Automaton Pattern Matching/i, /DFA Transition Table/i],
    ['manachers-algorithm', /Manacher's Algorithm/i, /Palindrome Radii/i],
    ['run-length-encoding', /Run-Length Encoding/i, /Encoded Runs/i],
    ['isomorphic-strings', /Isomorphic Strings/i, /Forward Map/i],
  ])('renders specialized visualizer mode and playback for %s', async (id, headingRe, markerRe) => {
    renderWithProviders(
      <Routes>
        <Route path="/workspace/strings/:algorithmId" element={<StringWorkspacePage />} />
      </Routes>,
      [`/workspace/strings/${id}`]
    );

    expect(await screen.findByRole('heading', { name: headingRe })).toBeInTheDocument();
    const visualizer = screen.getByTestId('string-visualizer');
    expect(visualizer).toBeInTheDocument();

    // Step forward so specialized panels populated during execution are rendered
    const nextBtn = screen.getByRole('button', { name: /Next Step/i });
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    await waitFor(() => {
      expect(within(visualizer).getByText(markerRe)).toBeInTheDocument();
    });
  });

  it('handles unknown string algorithm IDs gracefully', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/workspace/strings/:algorithmId" element={<StringWorkspacePage />} />
      </Routes>,
      ['/workspace/strings/does-not-exist']
    );
    expect(await screen.findByText(/Unknown String Algorithm: does-not-exist/i)).toBeInTheDocument();
  });

  it('supports String Comparison Laboratory cohorts, duplicate prevention, participant limits, and mode changes', async () => {
    renderWithProviders(<StringLaboratoryPage />, ['/workspace/strings/compare']);
    expect(await screen.findByRole('heading', { name: /String Comparison Laboratory/i })).toBeInTheDocument();

    // Wait for default Pattern Matching cohort panels
    expect(await screen.findByTestId('lab-panel-knuth-morris-pratt')).toBeInTheDocument();
    expect(await screen.findByTestId('lab-panel-boyer-moore')).toBeInTheDocument();

    // Duplicate participant prevention
    const p2Select = screen.getByLabelText('Participant 2');
    fireEvent.change(p2Select, { target: { value: 'knuth-morris-pratt' } });
    expect(screen.getByTestId('lab-error')).toHaveTextContent(/distinct algorithm/i);

    // Add 3rd participant and verify max 3 cap
    const addBtn = screen.getByRole('button', { name: /\+ Add Participant/i });
    fireEvent.click(addBtn);
    expect(await screen.findByTestId('lab-panel-naive-pattern-matching')).toBeInTheDocument();
    expect(addBtn).toBeDisabled();

    // Switch to Cohort B (Palindrome Searching)
    fireEvent.change(screen.getByLabelText('Laboratory mode'), {
      target: { value: 'palindrome-cohort' },
    });
    expect(await screen.findByTestId('lab-panel-manachers-algorithm')).toBeInTheDocument();
    expect(await screen.findByTestId('lab-panel-longest-palindromic-substring')).toBeInTheDocument();
  });

  it('exposes all 15 algorithm entries in STRING_CATALOGUE with valid slugs', () => {
    expect(STRING_CATALOGUE).toHaveLength(15);
    expect(new Set(STRING_CATALOGUE.map((c) => c.id)).size).toBe(15);
  });
});
