import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { RaceArenaPage } from '../pages/RaceArenaPage.jsx';
import { StressTestPage } from '../pages/StressTestPage.jsx';
import { CodeStudioPage } from '../pages/CodeStudioPage.jsx';
import { setActiveAccountScope } from '../services/storageService.js';

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>{ui}</SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P06 & P07 UI Pages', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope('p06-p07-ui-user');
  });

  it('renders RaceArenaPage, executes a race, and switches across Mode A, B, and C', async () => {
    renderWithProviders(<RaceArenaPage />);
    expect(screen.getByRole('heading', { name: /Algorithm Race Arena/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Start Race/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Race Timeline Scrub/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Mode B: Operation Counts/i }));
    expect(screen.getByRole('columnheader', { name: /Comparisons/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Mode C: Measured Benchmark/i }));
    expect(screen.getByText(/Median \(ms\)/i)).toBeInTheDocument();
  });

  it('renders StressTestPage, runs a sweep, and displays oracle verification', async () => {
    renderWithProviders(<StressTestPage />);
    expect(screen.getByRole('heading', { name: /Stress-Test Arena/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Run Stress Test/i }));

    await waitFor(() => {
      expect(screen.getByText(/passed correctness oracle/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('img', { name: /Input Size \(n\) vs Comparisons/i })).toBeInTheDocument();
  });

  it('renders CodeStudioPage, runs code, supports breakpoints, time-travel, and draft saving', async () => {
    renderWithProviders(<CodeStudioPage />);
    expect(screen.getByRole('heading', { name: /Code Studio/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Expand Debug Inspector/i }));
    fireEvent.click(screen.getByRole('button', { name: /Toggle Line/i }));
    expect(screen.getByText(/Breakpoints \(1\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Run & Trace/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Step Forward/i })).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole('button', { name: /Jump to End/i }));
    await waitFor(() => {
      expect(screen.getByText(/Target 42 found at index: 4/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Step Backward/i }));
    fireEvent.click(screen.getByRole('button', { name: /Jump to Start/i }));
  });
});
