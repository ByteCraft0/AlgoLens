import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import App from '../App.jsx';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { TURNSTILE_TEST_SITE_KEYS } from '../auth/captchaConfig.js';
import { resetTurnstileLoaderForTests, setTurnstileApiForTests } from '../auth/turnstileLoader.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { ProtectedRoute } from '../components/auth/ProtectedRoute.jsx';
import { isCompanionRouteSupported } from '../components/companions/CompanionHost.jsx';
import { PrivacyPage } from '../pages/PrivacyPage.jsx';
import { TermsPage } from '../pages/TermsPage.jsx';
import { SignupPage } from '../pages/SignupPage.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { AccountSecurityPage } from '../pages/AccountSecurityPage.jsx';
import { AccountSettingsPage } from '../pages/AccountSettingsPage.jsx';
import { SW_CACHE_NAME, isCacheableRequestPolicy } from '../offline/swPolicy.js';
import { getSyncConsentState } from '../services/cloudSyncService.js';
import { saveStoredSettings } from '../services/storageService.js';
import { cleanupMockAuthSession, enableMockAuthSession } from './helpers/mockAuthSession.js';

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

function createTurnstileHarness() {
  let seq = 1;
  const instances = new Map();
  return {
    render: vi.fn((el, opts) => {
      const id = `ts-ready-${seq++}`;
      instances.set(id, { el, opts });
      return id;
    }),
    reset: vi.fn(),
    remove: vi.fn((id) => instances.delete(id)),
    emitToken(token = 'turnstile-ready-tok') {
      const list = Array.from(instances.values());
      list[list.length - 1]?.opts?.callback?.(token);
    },
  };
}

function makeSupabaseMock() {
  return {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signUp: vi.fn(async () => ({
        data: { user: { id: 'u-ready-1', email: 'learner@example.com' }, session: null },
        error: null,
      })),
      signInWithOtp: vi.fn(async () => ({ data: {}, error: null })),
      signInWithPassword: vi.fn(async () => ({
        data: {
          user: { id: 'u-ready-1', email: 'learner@example.com' },
          session: { access_token: 'tok-1', user: { id: 'u-ready-1', email: 'learner@example.com' } },
        },
        error: null,
      })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
    })),
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: vi.fn(async () => ({ data: null, error: null })),
      })),
    },
  };
}

describe('v5.0.1 Public Launch Readiness — Terms, Privacy, Navigation & Isolation', () => {
  let origHash;
  let origInnerWidth;

  beforeEach(() => {
    origHash = window.location.hash;
    origInnerWidth = window.innerWidth;
    localStorage.clear();
    sessionStorage.clear();
    cleanupMockAuthSession();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', 'true');
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'algolens.5.0@gmail.com');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'false');
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'false');
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
  });

  afterEach(() => {
    cleanup();
    cleanupMockAuthSession();
    resetTurnstileLoaderForTests();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    window.location.hash = origHash || '';
    window.innerWidth = origInnerWidth;
    document.documentElement.classList.remove('dark', 'light');
  });

  it('allows unauthenticated public access to /terms, /privacy, and /support while isolating protected routes', async () => {
    setSupabaseClientForTests(makeSupabaseMock());

    window.location.hash = '#/terms';
    const rTerms = render(<App />);
    expect(await screen.findByRole('heading', { name: /Terms of Use \(Draft\)/i })).toBeInTheDocument();
    expect(screen.getByText(/Draft — Pending Owner & Advisor Approval/i)).toBeInTheDocument();
    expect(screen.queryByTestId('continue-learning-card')).not.toBeInTheDocument();
    rTerms.unmount();

    window.location.hash = '#/privacy';
    const rPrivacy = render(<App />);
    expect(await screen.findByRole('heading', { name: /Privacy, Security & Support/i })).toBeInTheDocument();
    expect(screen.queryByTestId('continue-learning-card')).not.toBeInTheDocument();
    rPrivacy.unmount();

    window.location.hash = '#/support';
    const rSupport = render(<App />);
    expect(await screen.findByRole('heading', { name: /Privacy, Security & Support/i })).toBeInTheDocument();
    expect(screen.getByText(/algolens\.5\.0@gmail\.com/i)).toBeInTheDocument();
    rSupport.unmount();

    // Protected routes fail closed and redirect to /login without exposing dashboards
    for (const protectedHash of ['#/dashboard', '#/profile', '#/account/security', '#/workspace/sorting/bubble-sort']) {
      window.location.hash = protectedHash;
      const rProtected = render(<App />);
      expect(await screen.findByRole('heading', { name: /Sign in to AlgoLens/i })).toBeInTheDocument();
      expect(screen.queryByText(/Security & Sessions/i)).not.toBeInTheDocument();
      expect(screen.queryByTestId('continue-learning-card')).not.toBeInTheDocument();
      rProtected.unmount();
    }

    // Companion overlay stays suppressed on public policy routes
    expect(isCompanionRouteSupported('/terms', 'all')).toBe(false);
    expect(isCompanionRouteSupported('/privacy', 'all')).toBe(false);
    expect(isCompanionRouteSupported('/support', 'all')).toBe(false);
  });

  it('provides consistent policy and support navigation across AuthLayout, ProtectedRoute fallback, PrivacyPage, TermsPage, and AccountSettingsPage', () => {
    const authView = renderWithProviders(
      <AuthLayout title="Sign in" subtitle="Subtitle">
        <div>Body</div>
      </AuthLayout>
    );
    expect(screen.getByRole('link', { name: /Privacy & Data Notice/i })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: /Terms of Use/i })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: /Support/i })).toHaveAttribute('href', '/support');
    authView.unmount();

    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    const unavailView = renderWithProviders(
      <Routes>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div>Hidden Dashboard</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      ['/dashboard']
    );
    expect(screen.getByRole('link', { name: /Terms of Use/i })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: /Privacy & Support/i })).toHaveAttribute('href', '/privacy');
    unavailView.unmount();

    const termsView = renderWithProviders(<TermsPage />, ['/terms']);
    expect(screen.getByRole('link', { name: /Back to Sign in/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /Privacy Policy/i })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: /Support Information/i })).toHaveAttribute('href', '/support');
    termsView.unmount();

    const privacyView = renderWithProviders(<PrivacyPage />, ['/privacy']);
    expect(screen.getByRole('link', { name: /Back to Sign in/i })).toHaveAttribute('href', '/login');
    expect(screen.getAllByRole('link', { name: /Terms of Use/i })[0]).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: /Registration status/i })).toHaveAttribute('href', '/signup');
    privacyView.unmount();

    const settingsView = renderWithProviders(<AccountSettingsPage />, ['/settings']);
    expect(screen.getByRole('link', { name: /Review full Privacy & Data Notice/i })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: /Terms of Use/i })).toHaveAttribute('href', '/terms');
    settingsView.unmount();
  });

  it('enforces unpreselected Terms acknowledgment separately from optional cloud sync on SignupPage', async () => {
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'true');
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);

    const turnstileApi = createTurnstileHarness();
    setTurnstileApiForTests(turnstileApi);
    const supabaseMock = makeSupabaseMock();
    setSupabaseClientForTests(supabaseMock);

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>,
      ['/signup']
    );

    await waitFor(() => expect(turnstileApi.render).toHaveBeenCalledTimes(1));

    const eligibilityCheckbox = screen.getByLabelText(/I confirm that I am 18 years of age or older/i);
    const termsCheckbox = screen.getByLabelText(/I have read and accept the/i);
    const privacyCheckbox = screen.getByLabelText(/I acknowledge the/i);
    const syncCheckbox = screen.getByLabelText(/Enable cross-device cloud synchronization/i);
    expect(eligibilityCheckbox).not.toBeChecked();
    expect(termsCheckbox).not.toBeChecked();
    expect(privacyCheckbox).not.toBeChecked();
    expect(syncCheckbox).not.toBeChecked();
    expect(eligibilityCheckbox).toHaveAttribute('aria-required', 'true');
    expect(termsCheckbox).toHaveAttribute('aria-required', 'true');
    expect(privacyCheckbox).toHaveAttribute('aria-required', 'true');
    expect(screen.getByText(/AlgoLens registration is currently available to individuals aged 18 years or older/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Terms of Use/i })[0]).toHaveAttribute('href', '/terms');
    expect(screen.getAllByRole('link', { name: /Privacy Notice/i })[0]).toHaveAttribute('href', '/privacy');

    await user.type(screen.getByLabelText(/Email address/i), 'student@example.com');
    await user.type(screen.getByLabelText('Create password'), 'correct horse battery');
    await user.type(screen.getByLabelText('Confirm password'), 'correct horse battery');
    act(() => turnstileApi.emitToken('tok-ready-1'));

    // Submitting without 18+ eligibility confirmation fails accessibly
    await user.click(screen.getByRole('button', { name: /Create account & verify/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/18 years of age or older/i);
    expect(supabaseMock.auth.signUp).not.toHaveBeenCalled();

    // Keyboard toggle (Space) on eligibility, Terms, and Privacy checkboxes while leaving optional sync unchecked
    eligibilityCheckbox.focus();
    expect(eligibilityCheckbox).toHaveFocus();
    await user.keyboard(' ');
    expect(eligibilityCheckbox).toBeChecked();

    await user.click(screen.getByRole('button', { name: /Create account & verify/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/accept the Terms of Use/i);
    expect(supabaseMock.auth.signUp).not.toHaveBeenCalled();

    termsCheckbox.focus();
    await user.keyboard(' ');
    expect(termsCheckbox).toBeChecked();

    await user.click(screen.getByRole('button', { name: /Create account & verify/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/acknowledge the Privacy Notice/i);
    expect(supabaseMock.auth.signUp).not.toHaveBeenCalled();

    privacyCheckbox.focus();
    await user.keyboard(' ');
    expect(privacyCheckbox).toBeChecked();
    expect(syncCheckbox).not.toBeChecked();

    act(() => turnstileApi.emitToken('tok-ready-2'));
    await user.click(screen.getByRole('button', { name: /Create account & verify/i }));

    await waitFor(() => expect(supabaseMock.auth.signUp).toHaveBeenCalledTimes(1));
    expect(getSyncConsentState('u-ready-1')).toBe('disabled');
  });

  it('keeps registration closed by default while preserving policy links and login compatibility', async () => {
    const supabaseMock = makeSupabaseMock();
    setSupabaseClientForTests(supabaseMock);

    renderWithProviders(
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      ['/signup']
    );

    expect(screen.getByText(/New account registration is currently closed/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Create password/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Terms of Use/i })[0]).toHaveAttribute('href', '/terms');
    expect(screen.getAllByRole('link', { name: /Privacy Notice/i })[0]).toHaveAttribute('href', '/privacy');

    fireEvent.click(screen.getByRole('link', { name: /Go to Sign in/i }));
    expect(await screen.findByRole('heading', { name: /Sign in to AlgoLens/i })).toBeInTheDocument();
    expect(supabaseMock.auth.signUp).not.toHaveBeenCalled();
  });

  it('supports Dark and Light themes, mobile viewports, safe policy rendering, and zero sensitive data leakage', () => {
    window.innerWidth = 320;
    saveStoredSettings({ theme: 'light' });

    const termsView = renderWithProviders(<TermsPage />, ['/terms']);
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(termsView.container.innerHTML).not.toMatch(/sb_secret_|service_role|BEGIN PRIVATE KEY/i);
    expect(screen.getByRole('heading', { name: /Terms of Use \(Draft\)/i })).toBeInTheDocument();
    expect(screen.getAllByText(/MIT License/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/algolens\.5\.0@gmail\.com/i)).toBeInTheDocument();
    // No fabricated jurisdiction, legal approval, or unilateral instant-apply policy clause; 18+ self-attestation clearly explained
    expect(termsView.container.textContent).not.toMatch(/governed by the laws of|updated terms apply once published/i);
    expect(termsView.container.textContent).toMatch(/aged 18 years or older/i);
    expect(termsView.container.textContent).toMatch(/self-attestation, not independently verified age identification/i);
    expect(termsView.container.textContent).toMatch(/material policy changes.*advance notice.*renewed acceptance where required/i);
    expect(termsView.container.textContent).toMatch(/no.*managed.*recovery guarantees/i);
    termsView.unmount();

    saveStoredSettings({ theme: 'dark' });
    const privacyView = renderWithProviders(<PrivacyPage />, ['/privacy']);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(privacyView.container.innerHTML).not.toMatch(/sb_secret_|service_role|BEGIN PRIVATE KEY/i);
    expect(privacyView.container.textContent).toMatch(/does not include user-accessible scheduled database backups/i);
    expect(privacyView.container.textContent).toMatch(/Point-in-Time Recovery \(PITR\) is unavailable/i);
    expect(privacyView.container.textContent).toMatch(/no managed recovery guarantees/i);
    expect(privacyView.container.textContent).toMatch(/24 hours.*distinct from provider-internal retention/i);
    expect(privacyView.container.textContent).toMatch(/disabled Web Analytics does not prevent infrastructure or security metadata processing/i);
    expect(privacyView.container.textContent).toMatch(/Supabase Assistant third-party AI data-sharing opt-in is disabled/i);

    // Official provider links are external with safe rel attributes
    const externalLinks = screen
      .getAllByRole('link')
      .filter((el) => el.getAttribute('href')?.startsWith('https://'));
    expect(externalLinks.map((el) => el.getAttribute('href'))).toEqual(
      expect.arrayContaining([
        'https://supabase.com/privacy',
        'https://www.cloudflare.com/privacypolicy/',
        'https://www.cloudflare.com/trust-hub/turnstile-privacy-addendum/',
        'https://policies.google.com/privacy',
        'https://www.jsdelivr.com/terms/privacy-policy',
      ])
    );
    for (const link of externalLinks) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    privacyView.unmount();
  });

  it('accurately describes account deletion & export constraints and preserves SW policy safety', async () => {
    const { session } = enableMockAuthSession({ userId: 'u-sec-1', email: 'learner@example.com' });
    setSupabaseClientForTests({
      auth: {
        getSession: vi.fn(async () => ({ data: { session }, error: null })),
        onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      },
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn(async () => ({ data: null, error: null })),
      })),
      storage: {
        from: vi.fn(() => ({
          createSignedUrl: vi.fn(async () => ({ data: null, error: null })),
        })),
      },
    });

    const secView = renderWithProviders(<AccountSecurityPage />, ['/account/security']);
    expect(await screen.findByText(/within 15 minutes/i)).toBeInTheDocument();
    expect(screen.getByText(/single-use server authorization token/i)).toBeInTheDocument();
    expect(screen.getByText(/does not include user-accessible scheduled database backups/i)).toBeInTheDocument();
    expect(screen.getByText(/no managed recovery guarantees/i)).toBeInTheDocument();
    expect(screen.getByText(/local storage on other devices is not remotely erased/i)).toBeInTheDocument();
    secView.unmount();

    // Service worker remains v5.0.1 and excludes auth/API endpoints
    const swSrc = fs.readFileSync('public/sw.js', 'utf8');
    expect(SW_CACHE_NAME).toBe('algolens-shell-v5.0.1');
    expect(swSrc).toContain("const CACHE_NAME = 'algolens-shell-v5.0.1';");
    expect(
      isCacheableRequestPolicy({
        url: 'https://algolens-ezc.pages.dev/index.html',
        origin: 'https://algolens-ezc.pages.dev',
        mode: 'navigate',
      })
    ).toBe(true);
    expect(
      isCacheableRequestPolicy({
        url: 'https://algolens-ezc.pages.dev/auth/v1/token',
        origin: 'https://algolens-ezc.pages.dev',
      })
    ).toBe(false);
    expect(
      isCacheableRequestPolicy({
        url: 'https://algolens-ezc.pages.dev/?code=one-time-pkce',
        origin: 'https://algolens-ezc.pages.dev',
        mode: 'navigate',
      })
    ).toBe(false);
  });
});
