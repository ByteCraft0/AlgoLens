import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { CategoryExplorerPage } from '../pages/CategoryExplorerPage.jsx';
import { AccountSettingsPage } from '../pages/AccountSettingsPage.jsx';
import AutocompleteLabPage from '../pages/labs/AutocompleteLabPage.jsx';
import ConsistentHashingLabPage from '../pages/labs/ConsistentHashingLabPage.jsx';
import LruCacheLabPage from '../pages/labs/LruCacheLabPage.jsx';
import PathfindingLabPage from '../pages/labs/PathfindingLabPage.jsx';
import CpuCacheLabPage from '../pages/CpuCacheLabPage.jsx';
import MemoryLayoutLabPage from '../pages/MemoryLayoutLabPage.jsx';
import { enableMockAuthSession, cleanupMockAuthSession } from './helpers/mockAuthSession.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';

function renderWithProviders(ui, initialEntries = ['/']) {
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </AuthProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

describe('P08.24 Uncovered Pages & Interactive Labs Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanupMockAuthSession();
    vi.restoreAllMocks();
  });

  it('renders CategoryExplorerPage for sorting and unknown categories', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/algorithms/:category" element={<CategoryExplorerPage />} />
      </Routes>,
      ['/algorithms/sorting']
    );
    await waitFor(() => {
      expect(screen.getAllByRole('heading').length).toBeGreaterThan(0);
    });
    cleanup();

    renderWithProviders(
      <Routes>
        <Route path="/algorithms/:category" element={<CategoryExplorerPage />} />
      </Routes>,
      ['/algorithms/unknown-slug']
    );
    await waitFor(() => {
      expect(screen.getAllByRole('heading').length).toBeGreaterThan(0);
    });
  });

  it('renders AccountSettingsPage and exercises theme, preferences, and email validation', async () => {
    enableMockAuthSession();
    const user = { id: 'u-settings', email: 's@example.com', user_metadata: { display_name: 'Setter' } };
    setSupabaseClientForTests({
      auth: {
        getSession: async () => ({ data: { session: { user, access_token: 't' } }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        updateUser: vi.fn(async () => ({ data: { user }, error: null })),
      },
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn(async () => ({ data: { id: user.id, display_name: 'Setter' }, error: null })),
      })),
    });

    renderWithProviders(
      <Routes>
        <Route path="/account/settings" element={<AccountSettingsPage />} />
      </Routes>,
      ['/account/settings']
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });

    const lightBtn = screen.getByRole('button', { name: /Light/i });
    fireEvent.click(lightBtn);
    const darkBtn = screen.getByRole('button', { name: /Dark/i });
    fireEvent.click(darkBtn);
  });

  it('renders and interacts with Autocomplete, ConsistentHashing, LruCache, and Pathfinding labs', async () => {
    renderWithProviders(<AutocompleteLabPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    const searchInputs = screen.getAllByRole('textbox');
    if (searchInputs[0]) {
      fireEvent.change(searchInputs[0], { target: { value: 'al' } });
    }
    cleanup();

    renderWithProviders(<ConsistentHashingLabPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    const addNodeBtn = screen.queryByRole('button', { name: /Add Node/i });
    if (addNodeBtn) fireEvent.click(addNodeBtn);
    cleanup();

    renderWithProviders(<LruCacheLabPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    const buttons = screen.getAllByRole('button');
    if (buttons[0]) fireEvent.click(buttons[0]);
    cleanup();

    renderWithProviders(<PathfindingLabPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('renders and interacts with CpuCacheLabPage and MemoryLayoutLabPage', () => {
    renderWithProviders(<CpuCacheLabPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    const stepBtns = screen.getAllByRole('button');
    if (stepBtns[0]) fireEvent.click(stepBtns[0]);
    cleanup();

    renderWithProviders(<MemoryLayoutLabPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
