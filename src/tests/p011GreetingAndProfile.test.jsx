import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  formatTimeBasedGreeting,
  getGreetingPeriodForDate,
  useTimeBasedGreeting,
} from '../hooks/useTimeBasedGreeting.js';
import { TimeOfDayIllustration } from '../components/dashboard/TimeOfDayIllustration.jsx';
import { UserAvatar } from '../components/profile/UserAvatar.jsx';
import { AccountMenu } from '../components/auth/AccountMenu.jsx';
import { AuthContext } from '../auth/AuthProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import {
  fetchOrCreateProfile,
  generateInitials,
  validateAvatarFile,
} from '../services/profileService.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';

function GreetingProbe({ displayName, isAuthenticated }) {
  const g = useTimeBasedGreeting({ displayName, isAuthenticated });
  return (
    <div>
      <span data-testid="period">{g.period}</span>
      <span data-testid="headline">{g.headline}</span>
      <span data-testid="needs-name">{String(g.needsDisplayName)}</span>
    </div>
  );
}

describe('P01.1 Time-Aware Greetings, Illustrations & Profiles', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    setSupabaseClientForTests(null);
    vi.unstubAllEnvs();
  });

  it('resolves exact local time greeting boundaries accurately', () => {
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 4, 59))).toBe('night');
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 5, 0))).toBe('morning');
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 11, 59))).toBe('morning');
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 12, 0))).toBe('afternoon');
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 16, 59))).toBe('afternoon');
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 17, 0))).toBe('evening');
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 20, 59))).toBe('evening');
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 21, 0))).toBe('night');
    expect(getGreetingPeriodForDate(new Date(2026, 0, 1, 0, 0))).toBe('night');
  });

  it('formats greetings for Unicode names, long names, empty names, and Guests', () => {
    expect(
      formatTimeBasedGreeting({ period: 'morning', displayName: 'Aditya', isAuthenticated: true })
        .headline
    ).toBe('Good morning, Aditya.');

    expect(
      formatTimeBasedGreeting({ period: 'afternoon', displayName: 'आदित्य', isAuthenticated: true })
        .headline
    ).toBe('Good afternoon, आदित्य.');

    const emptyName = formatTimeBasedGreeting({
      period: 'evening',
      displayName: '',
      isAuthenticated: true,
    });
    expect(emptyName.headline).toBe('Good evening.');
    expect(emptyName.needsDisplayName).toBe(true);

    const guest = formatTimeBasedGreeting({
      period: 'night',
      displayName: 'ShouldNotLeak',
      isAuthenticated: false,
    });
    expect(guest.headline).toBe('Welcome back.');
    expect(guest.needsDisplayName).toBe(false);
  });

  it('updates greeting on time boundary and cleans up timers on unmount', () => {
    vi.setSystemTime(new Date(2026, 0, 1, 11, 59, 58));
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
    const { unmount } = render(<GreetingProbe displayName="Aditya" isAuthenticated />);

    expect(screen.getByTestId('headline')).toHaveTextContent('Good morning, Aditya.');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId('headline')).toHaveTextContent('Good afternoon, Aditya.');

    unmount();
    expect(clearTimeoutSpy).toHaveBeenCalled();
  });

  it('renders all four original time-of-day SVG illustrations', () => {
    const { container, rerender } = render(<TimeOfDayIllustration period="morning" />);
    expect(container.querySelector('svg[data-period="morning"]')).toBeInTheDocument();

    rerender(<TimeOfDayIllustration period="afternoon" />);
    expect(container.querySelector('svg[data-period="afternoon"]')).toBeInTheDocument();

    rerender(<TimeOfDayIllustration period="evening" />);
    expect(container.querySelector('svg[data-period="evening"]')).toBeInTheDocument();

    rerender(<TimeOfDayIllustration period="night" />);
    expect(container.querySelector('svg[data-period="night"]')).toBeInTheDocument();
  });

  it('generates Unicode-safe initials and falls back gracefully on image load error', () => {
    expect(generateInitials('Aditya Verma')).toBe('AV');
    expect(generateInitials('Aditya')).toBe('AD');
    expect(generateInitials('आदित्य')).toBe('आद');
    expect(generateInitials('')).toBe('AL');

    render(<UserAvatar displayName="Aditya Verma" avatarUrl="https://broken.invalid/a.png" />);
    const img = screen.getByRole('img', { name: /Aditya Verma avatar/i });
    fireEvent.error(img);
    expect(screen.getByText('AV')).toBeInTheDocument();
  });

  it('validates allowed image types and rejects SVG/oversized avatar uploads', () => {
    expect(validateAvatarFile({ type: 'image/png', size: 1024 }).valid).toBe(true);
    expect(validateAvatarFile({ type: 'image/jpeg', size: 1024 }).valid).toBe(true);
    expect(validateAvatarFile({ type: 'image/webp', size: 1024 }).valid).toBe(true);
    expect(validateAvatarFile({ type: 'image/svg+xml', size: 512 }).valid).toBe(false);
    expect(validateAvatarFile({ type: 'text/html', size: 512 }).valid).toBe(false);
    expect(validateAvatarFile({ type: 'image/png', size: 3 * 1024 * 1024 }).valid).toBe(false);
  });

  it('initializes profiles idempotently when row does not yet exist', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');

    const maybeSingleMock = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({
        data: { id: 'u-1', display_name: 'Aditya', avatar_path: null },
        error: null,
      });

    const upsertMock = vi.fn(() => ({
      select: () => ({ maybeSingle: maybeSingleMock }),
    }));

    setSupabaseClientForTests({
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: maybeSingleMock }) }),
        upsert: upsertMock,
      }),
    });

    const profile = await fetchOrCreateProfile({
      id: 'u-1',
      user_metadata: { display_name: 'Aditya' },
    });

    expect(profile.display_name).toBe('Aditya');
    expect(upsertMock).toHaveBeenCalledWith(
      { id: 'u-1', display_name: 'Aditya' },
      { onConflict: 'id', ignoreDuplicates: true }
    );
  });

  it('renders AccountMenu for authenticated users with masked contact, Escape focus restore, and signOut', async () => {
    const signOut = vi.fn().mockResolvedValue({ error: null });
    render(
      <ThemeProvider>
        <SettingsProvider>
          <AuthContext.Provider
            value={{
              isAuthenticated: true,
              isInitializing: false,
              user: { id: 'u-1', email: 'aditya@example.com', email_confirmed_at: '2026-01-01' },
              displayName: 'Aditya',
              avatarUrl: null,
              signOut,
            }}
          >
            <MemoryRouter>
              <AccountMenu />
            </MemoryRouter>
          </AuthContext.Provider>
        </SettingsProvider>
      </ThemeProvider>
    );

    const trigger = screen.getByRole('button', { name: /Account menu/i });
    fireEvent.click(trigger);
    expect(screen.getByText('a•••a@example.com')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /My Profile/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Saved Algorithms/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: /Sign out/i }));
    });
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});
