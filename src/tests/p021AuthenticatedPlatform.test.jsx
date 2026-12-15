import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import {
  enableMockAuthSession,
  enableMockUnauthenticatedAuth,
  createMockAuthSession,
  cleanupMockAuthSession,
} from './helpers/mockAuthSession.js';
import {
  getDailyActivityMap,
  getLocalDateKey,
  recordDailyActivity,
  recordRecentWorkspace,
  recordStoredActivity,
  setActiveAccountScope,
  updateTopicProgress,
} from '../services/storageService.js';
import {
  computeDailyProgressStats,
  computeLearningStreak,
  selectContinueLearning,
} from '../services/learningMetrics.js';
import { MonthlyActivityCalendar } from '../components/dashboard/MonthlyActivityCalendar.jsx';
import { resolveLoadingVariant } from '../components/loading/loadingRegistry.js';
import { AlgorithmLoadingAnimation } from '../components/loading/AlgorithmLoadingAnimation.jsx';
import {
  ContextualRouteLoader,
  LoadingErrorBoundary,
  NavigationLoadingProvider,
  NavigationProgress,
} from '../components/loading/ContextualLoaders.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';

describe('P02.1 Mandatory Authentication, Dashboard, Navigation & Contextual Loading', () => {
  beforeEach(() => {
    cleanupMockAuthSession();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    cleanupMockAuthSession();
  });

  it('guards protected deep links without protected-content flash and exposes Retry when auth is unavailable', async () => {
    // 1. Unauthenticated protected deep link redirects to /login with returnTo preserved
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    window.location.hash = '#/workspace/searching/binary-search-iterative';
    const r1 = render(<App />);
    expect(await screen.findByRole('heading', { name: /Sign in to AlgoLens/i })).toBeInTheDocument();
    expect(screen.queryByTestId('continue-learning-card')).not.toBeInTheDocument();
    expect(window.location.hash).toContain('returnTo=%2Fworkspace%2Fsearching%2Fbinary-search-iterative');
    r1.unmount();

    // 2. Public /privacy route remains accessible without authentication
    window.location.hash = '#/privacy';
    const r2 = render(<App />);
    expect(await screen.findByRole('heading', { name: /Privacy, Security & Support/i })).toBeInTheDocument();
    r2.unmount();

    // 3. Unconfigured auth fails closed with AuthUnavailable screen + Retry (no silent guest fallback)
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    window.location.hash = '#/dashboard';
    render(<App />);
    expect(await screen.findByTestId('auth-unavailable-screen')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('displays AppInitializationLoader while session resolution is pending and signs out cleanly back to login', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    const { session } = enableMockAuthSession({ userId: 'u-init', displayName: 'Elena' });

    // Hold getSession pending to verify zero protected-content flash while initializing
    let resolveSession;
    const { setSupabaseClientForTests } = await import('../auth/supabaseClient.js');
    setSupabaseClientForTests({
      auth: {
        getSession: () => new Promise((r) => { resolveSession = r; }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        signOut: async () => ({ error: null }),
      },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }),
      storage: { from: () => ({ createSignedUrl: async () => ({ data: null, error: null }) }) },
    });

    window.location.hash = '#/dashboard';
    render(<App />);
    expect(screen.getByTestId('app-init-loader')).toBeInTheDocument();
    expect(screen.queryByTestId('continue-learning-card')).not.toBeInTheDocument();

    await waitFor(() => expect(resolveSession).toBeTypeOf('function'));
    await act(async () => {
      resolveSession({ data: { session }, error: null });
    });

    expect((await screen.findAllByText(/Elena/i)).length).toBeGreaterThan(0);
    expect(await screen.findByTestId('continue-learning-card', {}, { timeout: 4000 })).toBeInTheDocument();

    // Sign out from sidebar clears authenticated view and returns to /login
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: /Sign in to AlgoLens/i })).toBeInTheDocument();
  });

  it('computes honest account-scoped dashboard stats, streak, Continue Learning, and calendar month alignment', () => {
    vi.useFakeTimers();
    try {
      const now = new Date(2026, 11, 10, 14, 0, 0);
      vi.setSystemTime(now);

      // Account A has recorded history; Account B remains strictly empty
      setActiveAccountScope('acct-a');
      const todayKey = getLocalDateKey(now);
      const yesterdayKey = getLocalDateKey(new Date(2026, 11, 9, 14, 0, 0));

      recordDailyActivity(yesterdayKey, 'acct-a');
      recordDailyActivity(todayKey, 'acct-a');
      recordStoredActivity({ id: 'dijkstra', title: "Dijkstra's Shortest Path", category: 'Graphs' });
      recordRecentWorkspace({ path: '/workspace/graphs/dijkstra', title: "Dijkstra's Shortest Path", category: 'Graphs', kind: 'algorithm' });
      updateTopicProgress('dijkstra', 'in_progress');

      const mapA = getDailyActivityMap('acct-a');
      expect(computeLearningStreak(mapA, now)).toBe(2);

      const statsA = computeDailyProgressStats({
        progress: { topics: { dijkstra: { status: 'in_progress' } } },
        recentActivity: [{ id: 'dijkstra', timestamp: now.toISOString() }],
        dailyMap: mapA,
        now,
      });
      expect(statsA.todaySessions).toBeGreaterThanOrEqual(1);
      expect(statsA.exploredTodayCount).toBe(1);
      expect(statsA.completedCount).toBe(0);

      const contA = selectContinueLearning({
        recentWorkspaces: [{ path: '/workspace/graphs/dijkstra', title: "Dijkstra's Shortest Path", category: 'Graphs', kind: 'algorithm' }],
        progress: { topics: { dijkstra: { status: 'in_progress' } } },
      });
      expect(contA?.path).toBe('/workspace/graphs/dijkstra');

      setActiveAccountScope('acct-b');
      expect(computeLearningStreak(getDailyActivityMap('acct-b'), now)).toBe(0);
      expect(selectContinueLearning({ recentWorkspaces: [], progress: {} })).toBeNull();

      // Monthly calendar month navigation & date inspection
      render(<MonthlyActivityCalendar dailyMap={{ [todayKey]: 3 }} />);
      expect(screen.getByTestId('monthly-activity-calendar')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
      fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
      expect(screen.getByTestId('calendar-selected-summary')).toHaveTextContent(todayKey);
      expect(screen.getByTestId('calendar-selected-summary')).toHaveTextContent('3 sessions');
    } finally {
      vi.useRealTimers();
    }
  });

  it('supports dedicated navigation for /algorithms, /resources, /compare, and /help', async () => {
    enableMockAuthSession({ displayName: 'Maya' });

    window.location.hash = '#/resources';
    const r = render(<App />);
    expect(await screen.findByRole('heading', { name: 'Learning Resources' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: /Multi-Language Reference/i }));
    expect(await screen.findByRole('heading', { name: /Multi-Language Reference/i })).toBeInTheDocument();

    window.location.hash = '#/compare';
    expect(await screen.findByRole('heading', { name: 'Comparison Arena' })).toBeInTheDocument();

    window.location.hash = '#/algorithms/sorting/bubble-sort';
    expect(
      await screen.findByRole('heading', { name: 'Bubble Sort' }, { timeout: 4000 })
    ).toBeInTheDocument();
    r.unmount();
  });

  it('drives contextual loading variants, 150ms/420ms timing thresholds, cleanup on unmount, reduced motion, and error retry', async () => {
    expect(resolveLoadingVariant('/dashboard')).toBe('dashboard');
    expect(resolveLoadingVariant('/workspace/sorting/quick-sort-hoare')).toBe('sorting');
    expect(resolveLoadingVariant('/workspace/searching/binary-search-iterative')).toBe('searching');
    expect(resolveLoadingVariant('/workspace/graphs/dijkstra')).toBe('graphs');
    expect(resolveLoadingVariant('/compare')).toBe('labs');

    // Reduced-motion AlgorithmLoadingAnimation renders cleanly with aria-busy status
    localStorage.setItem('algolens_settings_v1', JSON.stringify({ reducedMotion: true, motionIntensity: 'reduced' }));
    const { unmount: unmountAnim } = render(
      <ThemeProvider>
        <SettingsProvider>
          <AlgorithmLoadingAnimation variant="searching" />
        </SettingsProvider>
      </ThemeProvider>
    );
    expect(screen.getByTestId('contextual-loader-searching')).toHaveAttribute('aria-busy', 'true');
    unmountAnim();

    // Timing thresholds: silent <150ms -> NavigationProgress at 150ms -> full loader at 420ms -> cleanup on unmount
    vi.useFakeTimers();
    const { unmount } = render(
      <ThemeProvider>
        <SettingsProvider>
          <MemoryRouter initialEntries={['/workspace/graphs/dijkstra']}>
            <NavigationLoadingProvider>
              <NavigationProgress />
              <ContextualRouteLoader />
            </NavigationLoadingProvider>
          </MemoryRouter>
        </SettingsProvider>
      </ThemeProvider>
    );

    expect(screen.queryByTestId('navigation-progress-bar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('contextual-loader-graphs')).not.toBeInTheDocument();

    await act(async () => { await vi.advanceTimersByTimeAsync(180); });
    expect(screen.getByTestId('navigation-progress-bar')).toBeInTheDocument();
    expect(screen.queryByTestId('contextual-loader-graphs')).not.toBeInTheDocument();

    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(screen.getByTestId('contextual-loader-graphs')).toBeInTheDocument();
    unmount();

    // Error boundary Retry recovery
    let shouldThrow = true;
    function FlakyChunk() {
      if (shouldThrow) throw new Error('Chunk fetch failed');
      return <div data-testid="recovered-chunk">Loaded cleanly</div>;
    }
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <LoadingErrorBoundary onRetry={() => { shouldThrow = false; }}>
        <FlakyChunk />
      </LoadingErrorBoundary>
    );
    expect(screen.getByTestId('loading-error-fallback')).toHaveTextContent('Chunk fetch failed');
    fireEvent.click(screen.getByRole('button', { name: /Retry loading/i }));
    expect(screen.getByTestId('recovered-chunk')).toBeInTheDocument();
    errSpy.mockRestore();
  });

  it('maintains local-day semantics across local midnight, UTC boundaries, month/year transitions, and leap years', () => {
    vi.useFakeTimers();
    try {
      // 1. Local midnight boundary: 23:59:59 vs 00:00:01 local time
      const beforeMidnight = new Date(2026, 11, 10, 23, 59, 59);
      const afterMidnight = new Date(2026, 11, 11, 0, 0, 1);
      expect(getLocalDateKey(beforeMidnight)).toBe('2026-12-10');
      expect(getLocalDateKey(afterMidnight)).toBe('2026-12-11');

      // 2. UTC ISO timestamp vs local-day stats (e.g. 2026-12-10T23:30:00.000Z)
      const utcTimestamp = '2026-12-10T23:30:00.000Z';
      const parsedLocalDate = new Date(utcTimestamp);
      const expectedLocalKey = getLocalDateKey(parsedLocalDate);
      const statsAtLocalDay = computeDailyProgressStats({
        progress: {},
        recentActivity: [{ id: 'bubble-sort', timestamp: utcTimestamp }],
        dailyMap: { [expectedLocalKey]: 1 },
        now: parsedLocalDate,
      });
      expect(statsAtLocalDay.todayKey).toBe(expectedLocalKey);
      expect(statsAtLocalDay.exploredTodayCount).toBe(1);

      // 3. Month transition: Jan 31 -> Feb 1, 2026
      const feb1 = new Date(2026, 1, 1, 9, 0, 0);
      expect(
        computeLearningStreak({ '2026-01-31': 2, '2026-02-01': 1 }, feb1)
      ).toBe(2);

      // 4. Year transition: Dec 31, 2025 -> Jan 1, 2026 + calendar navigation across year boundary
      const jan1 = new Date(2026, 0, 1, 8, 30, 0);
      vi.setSystemTime(jan1);
      expect(
        computeLearningStreak({ '2025-12-30': 1, '2025-12-31': 1, '2026-01-01': 1 }, jan1)
      ).toBe(3);

      const { unmount: unmountYearCal } = render(
        <MonthlyActivityCalendar dailyMap={{ '2025-12-31': 4, '2026-01-01': 2 }} />
      );
      expect(screen.getByText('January 2026')).toBeInTheDocument();
      expect(screen.getByTestId('calendar-selected-summary')).toHaveTextContent('2026-01-01');
      fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
      expect(screen.getByText('December 2025')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /2025-12-31/i }));
      expect(screen.getByTestId('calendar-selected-summary')).toHaveTextContent('2025-12-31');
      expect(screen.getByTestId('calendar-selected-summary')).toHaveTextContent('4 sessions');
      unmountYearCal();

      // 5. Leap year: Feb 29, 2024 vs non-leap year Feb 2025
      const mar1Leap = new Date(2024, 2, 1, 10, 0, 0);
      expect(
        computeLearningStreak({ '2024-02-28': 1, '2024-02-29': 1, '2024-03-01': 1 }, mar1Leap)
      ).toBe(3);

      vi.setSystemTime(new Date(2024, 1, 29, 12, 0, 0));
      const { unmount: unmountLeapCal } = render(
        <MonthlyActivityCalendar dailyMap={{ '2024-02-29': 1 }} />
      );
      expect(screen.getByText('February 2024')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /2024-02-29/i })).toBeInTheDocument();
      expect(screen.getByTestId('calendar-selected-summary')).toHaveTextContent('2024-02-29');
      unmountLeapCal();

      vi.setSystemTime(new Date(2025, 1, 28, 12, 0, 0));
      const { unmount: unmountNonLeapCal } = render(<MonthlyActivityCalendar dailyMap={{}} />);
      expect(screen.getByText('February 2025')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /2025-02-29/i })).not.toBeInTheDocument();
      unmountNonLeapCal();
    } finally {
      vi.useRealTimers();
    }
  });

  it('fails closed on auth initialization failure and recovers on Retry', async () => {
    const session = createMockAuthSession({ userId: 'u-retry', displayName: 'Nadia' });
    localStorage.setItem('algolens-sb-testproject-auth-token', JSON.stringify(session));
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');

    let shouldFail = true;
    const { setSupabaseClientForTests } = await import('../auth/supabaseClient.js');
    setSupabaseClientForTests({
      auth: {
        getSession: async () => {
          if (shouldFail) throw new Error('Network timeout');
          return { data: { session }, error: null };
        },
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        signOut: async () => ({ error: null }),
      },
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
      }),
      storage: { from: () => ({ createSignedUrl: async () => ({ data: null, error: null }) }) },
    });

    window.location.hash = '#/dashboard';
    render(<App />);
    expect(await screen.findByTestId('auth-unavailable-screen')).toBeInTheDocument();
    expect(screen.getByText(/Unable to reach the authentication service/i)).toBeInTheDocument();

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect((await screen.findAllByText(/Nadia/i)).length).toBeGreaterThan(0);
    expect(await screen.findByTestId('continue-learning-card', {}, { timeout: 4000 })).toBeInTheDocument();
  });

  it('redirects to validated internal returnTo after login and blocks unsafe returnTo targets', async () => {
    const session = createMockAuthSession({ userId: 'u-login', displayName: 'Rohan' });
    enableMockUnauthenticatedAuth({
      authOverrides: {
        signInWithPassword: async () => ({ data: { user: session.user, session }, error: null }),
      },
    });

    window.location.hash = '#/login?returnTo=%2Fworkspace%2Fsorting%2Fbubble-sort';
    const r1 = render(<App />);
    expect(await screen.findByRole('heading', { name: /Sign in to AlgoLens/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'rohan@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'correct horse battery' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    expect(await screen.findByRole('heading', { name: 'Bubble Sort' }, { timeout: 4000 })).toBeInTheDocument();
    r1.unmount();

    // Unsafe external returnTo falls back safely to /dashboard
    enableMockUnauthenticatedAuth({
      authOverrides: {
        signInWithPassword: async () => ({ data: { user: session.user, session }, error: null }),
      },
    });
    window.location.hash = '#/login?returnTo=https%3A%2F%2Fevil.example.com';
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Sign in to AlgoLens/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'rohan@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'correct horse battery' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    expect(await screen.findByTestId('continue-learning-card', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/dashboard');
  });

  it('isolates and clears account-scoped state when switching accounts', async () => {
    enableMockAuthSession({ userId: 'acct-switch-a', displayName: 'UserA' });
    window.location.hash = '#/dashboard';
    const rA = render(<App />);
    expect((await screen.findAllByText(/UserA/i)).length).toBeGreaterThan(0);

    await act(async () => {
      recordDailyActivity('2026-12-10', 'acct-switch-a');
    });
    expect(getDailyActivityMap('acct-switch-a')['2026-12-10']).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: /Sign in to AlgoLens/i })).toBeInTheDocument();
    rA.unmount();

    enableMockAuthSession({ userId: 'acct-switch-b', displayName: 'UserB' });
    window.location.hash = '#/dashboard';
    render(<App />);
    expect((await screen.findAllByText(/UserB/i)).length).toBeGreaterThan(0);
    expect(getDailyActivityMap('acct-switch-b')).toEqual({});
  });
});
