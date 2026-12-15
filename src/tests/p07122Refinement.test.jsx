import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { AdaptiveLoadingProvider } from '../loading/AdaptiveLoadingContext.jsx';
import { CompanionHost, hasSafeCompanionSpace } from '../components/companions/CompanionHost.jsx';
import { RouteTransitionLayer } from '../components/loading/RouteTransitionLayer.jsx';
import { ROUTE_TRANSITION_DURATIONS_MS } from '../hooks/useCompanionPreferences.js';
import { loadChallengesForFilter } from '../learning/questionBankLoader.js';
import { validateChallengeDefinition } from '../learning/challengeContract.js';
import { getAllCurriculumEntries } from '../data/curriculumMeta.js';
import PracticeArenaPage from '../pages/PracticeArenaPage.jsx';
import { resetStoredSettings, saveStoredSettings } from '../services/storageService.js';

function renderWithProviders(ui, { initialEntries = ['/dashboard'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ThemeProvider>
        <SettingsProvider>
          <AdaptiveLoadingProvider>{ui}</AdaptiveLoadingProvider>
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P07.12.2 Final UI/UX Refinement', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStoredSettings();
  });

  it('auto-hides companions when viewport lacks safe unused space and removes floating cards', () => {
    expect(hasSafeCompanionSpace('/dashboard', 390, 844)).toBe(false);
    expect(hasSafeCompanionSpace('/dashboard', 1280, 800)).toBe(true);
    expect(hasSafeCompanionSpace('/code-studio', 1280, 800)).toBe(false);
    expect(hasSafeCompanionSpace('/code-studio', 1440, 900)).toBe(true);

    const origW = window.innerWidth;
    const origH = window.innerHeight;
    try {
      window.innerWidth = 390;
      window.innerHeight = 844;
      saveStoredSettings({ companionEnabled: true, companionPlacement: 'all' });
      const { unmount } = renderWithProviders(<CompanionHost global />, { initialEntries: ['/dashboard'] });
      expect(screen.queryByTestId('companion-host')).toBeNull();
      unmount();

      window.innerWidth = 1280;
      window.innerHeight = 800;
      renderWithProviders(<CompanionHost global />, { initialEntries: ['/dashboard'] });
      const host = screen.getByTestId('companion-host');
      expect(host).toBeInTheDocument();
      // No floating card container or quote text
      expect(host.className).not.toContain('backdrop-blur');
      expect(host.textContent.trim()).toBe('');
    } finally {
      window.innerWidth = origW;
      window.innerHeight = origH;
    }
  });

  it('uses Material Design route transition durations (300-450ms) and hides pulse bar when not genuinely loading', () => {
    expect(ROUTE_TRANSITION_DURATIONS_MS.balanced).toBeGreaterThanOrEqual(300);
    expect(ROUTE_TRANSITION_DURATIONS_MS.balanced).toBeLessThanOrEqual(450);
    expect(ROUTE_TRANSITION_DURATIONS_MS.cinematic).toBeGreaterThanOrEqual(300);
    expect(ROUTE_TRANSITION_DURATIONS_MS.cinematic).toBeLessThanOrEqual(450);

    saveStoredSettings({ routeTransitionsEnabled: true, routeTransitionSpeed: 'balanced' });
    renderWithProviders(
      <RouteTransitionLayer>
        <div>Destination</div>
      </RouteTransitionLayer>
    );
    expect(screen.queryByTestId('route-transition-pulse')).toBeNull();
  });

  it('provides >= 5 valid challenges for all 184 curriculum algorithms with balanced difficulties', async () => {
    const all = await loadChallengesForFilter({ categoryKey: 'all', challengeType: 'all' });
    const entries = getAllCurriculumEntries();
    expect(entries).toHaveLength(184);
    expect(all.length).toBeGreaterThanOrEqual(920);

    const counts = new Map();
    const difficulties = { beginner: 0, intermediate: 0, advanced: 0 };
    for (const c of all) {
      const check = validateChallengeDefinition(c);
      expect(check.valid, `${c.id}: ${check.errors.join('; ')}`).toBe(true);
      counts.set(c.algorithmId, (counts.get(c.algorithmId) || 0) + 1);
      difficulties[c.difficulty] = (difficulties[c.difficulty] || 0) + 1;
    }

    for (const entry of entries) {
      expect(counts.get(entry.id) || 0, `Algorithm ${entry.id} has < 5 challenges`).toBeGreaterThanOrEqual(5);
    }
    expect(difficulties.beginner).toBeGreaterThanOrEqual(150);
    expect(difficulties.intermediate).toBeGreaterThanOrEqual(300);
    expect(difficulties.advanced).toBeGreaterThanOrEqual(150);
  });

  it('renders PracticeArenaPage with all challenges, search, and pagination', async () => {
    renderWithProviders(<PracticeArenaPage />);
    await waitFor(() => {
      expect(screen.getByText(/1004 Challenges/i)).toBeInTheDocument();
    });

    const nextBtn = screen.getByRole('button', { name: /Next challenge page/i });
    fireEvent.click(nextBtn);
    expect(screen.getByText(/26–50 of 1004/i)).toBeInTheDocument();

    const searchInput = screen.getByRole('searchbox', { name: /Search challenges/i });
    fireEvent.change(searchInput, { target: { value: 'dijkstra' } });
    await waitFor(() => {
      expect(screen.queryByText(/1004 Challenges/i)).toBeNull();
    });
  });
});
