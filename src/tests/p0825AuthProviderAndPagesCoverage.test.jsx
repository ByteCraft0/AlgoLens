import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import PracticeArenaPage from '../pages/PracticeArenaPage.jsx';
import CrossLanguageBenchmarkPage from '../pages/labs/CrossLanguageBenchmarkPage.jsx';
import PathfindingLabPage from '../pages/labs/PathfindingLabPage.jsx';
import { computeGraphLayout, computeEdgeGeometry } from '../algorithms/graphs/layoutEngine.js';
import { enableMockAuthSession, cleanupMockAuthSession } from './helpers/mockAuthSession.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';

function AuthConsumer() {
  const auth = useAuth();
  return (
    <div>
      <span data-testid="auth-status">{auth.isAuthenticated ? 'signed-in' : 'signed-out'}</span>
      <button type="button" onClick={() => auth.updateStaySignedIn(!auth.staySignedIn)}>Toggle Stay</button>
      <button type="button" onClick={() => auth.clearCallbackOutcome()}>Clear Outcome</button>
      <button type="button" onClick={() => auth.signOut()}>Sign Out</button>
    </div>
  );
}

function wrap(ui) {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <SettingsProvider>
          <AuthProvider>{ui}</AuthProvider>
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P08.25 AuthProvider, Labs, PracticeArena & Graph Layout Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanupMockAuthSession();
    vi.restoreAllMocks();
  });

  it('exercises AuthProvider state transitions (SIGNED_IN, TOKEN_REFRESHED, SIGNED_OUT, staySignedIn, signOut)', async () => {
    enableMockAuthSession();
    let stateCb = null;
    const user = { id: 'u-ap', email: 'ap@example.com', user_metadata: { display_name: 'AP' } };
    setSupabaseClientForTests({
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        onAuthStateChange: (cb) => {
          stateCb = cb;
          return { data: { subscription: { unsubscribe: () => {} } } };
        },
        signOut: vi.fn(async () => ({ error: null })),
      },
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn(async () => ({ data: { id: user.id, display_name: 'AP' }, error: null })),
      })),
    });

    wrap(<AuthConsumer />);
    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('signed-out');
    });

    await act(async () => {
      stateCb('SIGNED_IN', { user, access_token: 't' });
    });
    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('signed-in');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Stay' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear Outcome' }));
    await act(async () => {
      stateCb('TOKEN_REFRESHED', { user, access_token: 't2' });
    });
    await act(async () => {
      stateCb('SIGNED_OUT', null);
    });
    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('signed-out');
    });
  });

  it('exercises PracticeArenaPage, CrossLanguageBenchmarkPage, and PathfindingLabPage interactions', async () => {
    wrap(<PracticeArenaPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    const hintBtn = screen.queryByRole('button', { name: /Hint/i });
    if (hintBtn) fireEvent.click(hintBtn);
    cleanup();

    wrap(<CrossLanguageBenchmarkPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    const runBench = screen.queryByRole('button', { name: /Run Benchmark/i });
    if (runBench) fireEvent.click(runBench);
    cleanup();

    wrap(<PathfindingLabPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    for (const label of [/Dijkstra/i, /A\*/i, /Run/i, /Reset|Clear/i]) {
      const btn = screen.queryByRole('button', { name: label });
      if (btn) fireEvent.click(btn);
    }
  });

  it('exercises computeGraphLayout across circular, grid, layered, and force modes plus edge geometry', () => {
    const graph = {
      vertices: ['A', 'B', 'C', 'D'],
      edges: [
        { from: 'A', to: 'B', weight: 1 },
        { from: 'B', to: 'A', weight: 2 },
        { from: 'C', to: 'D', weight: 3 },
        { from: 'A', to: 'A', weight: 1 },
      ],
      positions: {
        A: { x: 100, y: 100 },
        B: { x: 200, y: 100 },
        C: { x: 100, y: 200 },
        D: { x: 200, y: 200 },
      },
    };
    for (const mode of ['circular', 'grid', 'layered', 'force', 'manual']) {
      const pos = computeGraphLayout(graph, mode);
      expect(Object.keys(pos).length).toBe(4);
    }
    const e1 = computeEdgeGeometry({ x: 100, y: 100 }, { x: 200, y: 100 }, { directed: true, reverseExists: true });
    const e2 = computeEdgeGeometry({ x: 100, y: 100 }, { x: 100, y: 100 }, { selfLoop: true });
    expect(e1).toBeTruthy();
    expect(e2).toBeTruthy();
  });
});


import { afterEach as afterEachImportLifecycle, vi as importLifecycle } from 'vitest';
import { act as settleReactUpdates } from '@testing-library/react';

afterEachImportLifecycle(async () => {
  await settleReactUpdates(async () => {
    await importLifecycle.dynamicImportSettled();
  });
});
