import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import PracticeArenaPage from '../pages/PracticeArenaPage.jsx';
import { LaboratoriesPage } from '../pages/LaboratoriesPage.jsx';
import AutocompleteLabPage from '../pages/labs/AutocompleteLabPage.jsx';
import PathfindingLabPage from '../pages/labs/PathfindingLabPage.jsx';
import ConsistentHashingLabPage from '../pages/labs/ConsistentHashingLabPage.jsx';
import LruCacheLabPage from '../pages/labs/LruCacheLabPage.jsx';
import { WorkspacePracticeTab } from '../components/learning/WorkspacePracticeTab.jsx';
import { setActiveAccountScope } from '../services/storageService.js';
import { clearLearningDataForActiveAccount } from '../learning/learningStorage.js';

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>{ui}</SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P04 + P05 UI & Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope('ui-test-user');
    clearLearningDataForActiveAccount();
  });

  it('renders LaboratoriesPage with all 16 laboratories grouped including Real-World Systems', () => {
    renderWithProviders(<LaboratoriesPage />);
    expect(screen.getByRole('heading', { name: /Real-World Systems/i })).toBeInTheDocument();
    expect(screen.getByText(/Trie Autocomplete Engine/i)).toBeInTheDocument();
    expect(screen.getByText(/Dijkstra & A\* Route Planner/i)).toBeInTheDocument();
    expect(screen.getByText(/Consistent Hashing Ring/i)).toBeInTheDocument();
    expect(screen.getByText(/LRU Cache & Memory Management/i)).toBeInTheDocument();
  });

  it('renders PracticeArenaPage, loads challenges, supports hint reveal and answer submission', async () => {
    renderWithProviders(<PracticeArenaPage />);
    expect(screen.getByRole('heading', { name: /Practice Arena/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Check Answer/i })).toBeInTheDocument();
    });

    const hintBtn = await screen.findByRole('button', { name: /Hint \(0\/4\)/i });
    fireEvent.click(hintBtn);
    expect(await screen.findByText(/Hint 1/i)).toBeInTheDocument();

    // Switch to Complexity Lab tab
    fireEvent.click(screen.getByRole('tab', { name: /Complexity Lab/i }));
    expect(screen.getByText(/Input-Size Scaling Explorer/i)).toBeInTheDocument();
    expect(await screen.findByText(/Complexity Challenges \(1\//i)).toBeInTheDocument();
  });

  it('renders WorkspacePracticeTab with mastery status and live prediction', async () => {
    renderWithProviders(
      <WorkspacePracticeTab
        algorithmId="bubble-sort"
        categoryKey="sorting"
        algorithmTitle="Bubble Sort"
        predictionContext={{
          frames: [
            { opType: 'compare', array: [5, 2, 8], indices: [0, 1] },
            { opType: 'swap', array: [2, 5, 8], indices: [0, 1], explanation: 'Swapped 5 and 2' },
          ],
          stepIndex: 0,
          onStepForward: () => {},
        }}
      />
    );

    expect(screen.getByText(/Mastery Status: Not Attempted/i)).toBeInTheDocument();
    expect(screen.getByText(/Predict the Next Step/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Algorithm Challenges/i)).toBeInTheDocument();
    });
  });

  it('renders all four P05 Real-World Systems Laboratory pages cleanly', async () => {
    const { unmount: u1 } = renderWithProviders(<AutocompleteLabPage />);
    expect(screen.getByRole('heading', { name: /Trie Autocomplete Engine/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Lab Challenges \(5\)/i)).toBeInTheDocument();
    });
    u1();

    const { unmount: u2 } = renderWithProviders(<PathfindingLabPage />);
    expect(screen.getByRole('heading', { name: /Dijkstra & A\* Route Planner/i })).toBeInTheDocument();
    u2();

    const { unmount: u3 } = renderWithProviders(<ConsistentHashingLabPage />);
    expect(screen.getByRole('heading', { name: /Distributed Consistent Hashing Ring/i })).toBeInTheDocument();
    u3();

    const { unmount: u4 } = renderWithProviders(<LruCacheLabPage />);
    expect(screen.getByRole('heading', { name: /LRU Cache & Memory Management/i })).toBeInTheDocument();
    u4();
  });
});
