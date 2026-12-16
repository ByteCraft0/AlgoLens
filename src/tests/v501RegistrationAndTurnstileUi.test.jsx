import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { TURNSTILE_TEST_SITE_KEYS } from '../auth/captchaConfig.js';
import { resetTurnstileLoaderForTests, setTurnstileApiForTests } from '../auth/turnstileLoader.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import { TurnstileWidget } from '../components/auth/TurnstileWidget.jsx';
import { OTPInput } from '../components/auth/OTPInput.jsx';
import { ProtectedRoute } from '../components/auth/ProtectedRoute.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { SignupPage } from '../pages/SignupPage.jsx';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage.jsx';
import { VerifyPage } from '../pages/VerifyPage.jsx';
import { AccountSecurityPage } from '../pages/AccountSecurityPage.jsx';
import { PrivacyPage } from '../pages/PrivacyPage.jsx';
import { cleanupMockAuthSession, enableMockAuthSession } from './helpers/mockAuthSession.js';
import { saveStoredSettings } from '../services/storageService.js';
import { AboutPage } from '../pages/AboutPage.jsx';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { activateServiceWorkerUpdateAndReload } from '../offline/swPolicy.js';
import * as swPolicy from '../offline/swPolicy.js';

function renderWithAppProviders(ui, initialEntries = ['/']) {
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

function createTurnstileApiHarness() {
  let seq = 1;
  const instances = new Map();
  const api = {
    render: vi.fn((el, opts) => {
      const id = `ts-widget-${seq++}`;
      instances.set(id, { el, opts });
      return id;
    }),
    reset: vi.fn(),
    remove: vi.fn((id) => {
      instances.delete(id);
    }),
    emitToken(token = 'mock-turnstile-token', index = -1) {
      const list = Array.from(instances.values());
      const target = index < 0 ? list[list.length - 1] : list[index];
      target?.opts?.callback?.(token);
    },
    emitExpired(index = -1) {
      const list = Array.from(instances.values());
      const target = index < 0 ? list[list.length - 1] : list[index];
      target?.opts?.['expired-callback']?.();
    },
    emitError(index = -1) {
      const list = Array.from(instances.values());
      const target = index < 0 ? list[list.length - 1] : list[index];
      target?.opts?.['error-callback']?.();
    },
    getLatestOpts() {
      const list = Array.from(instances.values());
      return list[list.length - 1]?.opts || null;
    },
    getActiveCount() {
      return instances.size;
    },
  };
  return api;
}

function makeSupabaseAuthMock() {
  return {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signUp: vi.fn(async () => ({
        data: { user: { id: 'u-new', email: 'new@example.com' }, session: null },
        error: null,
      })),
      signInWithPassword: vi.fn(async () => ({
        data: {
          user: { id: 'u-1', email: 'learner@example.com', user_metadata: { display_name: 'Learner' } },
          session: {
            access_token: 'tok-123',
            user: { id: 'u-1', email: 'learner@example.com', user_metadata: { display_name: 'Learner' } },
          },
        },
        error: null,
      })),
      signInWithOtp: vi.fn(async () => ({ data: {}, error: null })),
      verifyOtp: vi.fn(async () => ({
        data: {
          user: { id: 'u-1', email: 'learner@example.com' },
          session: { access_token: 'tok-123', user: { id: 'u-1', email: 'learner@example.com' } },
        },
        error: null,
      })),
      resend: vi.fn(async () => ({ data: {}, error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ data: {}, error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
      upsert: vi.fn(async () => ({ error: null })),
    })),
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: vi.fn(async () => ({ data: null, error: null })),
      })),
    },
  };
}

describe('v5.0.1 TurnstileWidget Lifecycle, Theme & Recovery', () => {
  let turnstileApi;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    turnstileApi = createTurnstileApiHarness();
    setTurnstileApiForTests(turnstileApi);
  });

  afterEach(() => {
    cleanup();
    resetTurnstileLoaderForTests();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('handles token acquisition, expiration, error retry, resetSignal, theme, and unmount cleanup', async () => {
    saveStoredSettings({ theme: 'light' });
    const onTokenChange = vi.fn();

    const { rerender, unmount } = render(
      <ThemeProvider>
        <TurnstileWidget
          siteKey={TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES}
          action="signup_password"
          onTokenChange={onTokenChange}
          resetSignal={0}
        />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(turnstileApi.render).toHaveBeenCalledTimes(1);
    });
    expect(turnstileApi.getLatestOpts()).toMatchObject({
      sitekey: TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES,
      theme: 'light',
      action: 'signup_password',
      size: 'flexible',
    });

    act(() => turnstileApi.emitToken('fresh-token-1'));
    expect(onTokenChange).toHaveBeenLastCalledWith('fresh-token-1');
    expect(screen.getByText('Verified')).toBeInTheDocument();

    // Expiration clears token and alerts user
    act(() => turnstileApi.emitExpired());
    expect(onTokenChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole('alert')).toHaveTextContent(/expired/i);

    // Error callback clears token and offers Retry button
    act(() => turnstileApi.emitError());
    expect(onTokenChange).toHaveBeenLastCalledWith(null);
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(turnstileApi.reset).toHaveBeenCalledTimes(1);

    // resetSignal clears token and resets widget
    act(() => turnstileApi.emitToken('fresh-token-2'));
    rerender(
      <ThemeProvider>
        <TurnstileWidget
          siteKey={TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES}
          action="signup_password"
          onTokenChange={onTokenChange}
          resetSignal={1}
        />
      </ThemeProvider>
    );
    expect(turnstileApi.reset).toHaveBeenCalledTimes(2);
    expect(onTokenChange).toHaveBeenLastCalledWith(null);

    // Unmount removes widget cleanly
    expect(turnstileApi.getActiveCount()).toBe(1);
    unmount();
    expect(turnstileApi.remove).toHaveBeenCalledTimes(1);
    expect(turnstileApi.getActiveCount()).toBe(0);
  });

  it('shows accessible error and retry action when Turnstile script fails to load', async () => {
    resetTurnstileLoaderForTests();
    const { container } = render(
      <ThemeProvider>
        <TurnstileWidget
          siteKey={TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES}
          action="login_password"
          onTokenChange={vi.fn()}
        />
      </ThemeProvider>
    );

    const script = document.querySelector('script[data-algolens-turnstile="true"]');
    expect(script).not.toBeNull();
    act(() => {
      script.dispatchEvent(new Event('error'));
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unable to load security verification widget/i);
    });
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
    expect(container.querySelector('[data-testid="turnstile-widget-container"]')).toBeInTheDocument();
  });
});

describe('v5.0.1 Registration, Auth Flows & Turnstile Integration', () => {
  let turnstileApi;
  let supabaseMock;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', 'true');
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'algolens.5.0@gmail.com');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'true');
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);

    turnstileApi = createTurnstileApiHarness();
    setTurnstileApiForTests(turnstileApi);

    supabaseMock = makeSupabaseAuthMock();
    setSupabaseClientForTests(supabaseMock);
  });

  afterEach(() => {
    cleanup();
    cleanupMockAuthSession();
    resetTurnstileLoaderForTests();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('enforces Turnstile on SignupPage, shows password rules & privacy link, prevents double submit, and resets token', async () => {
    renderWithAppProviders(
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>,
      ['/signup']
    );

    await waitFor(() => expect(turnstileApi.render).toHaveBeenCalledTimes(1));

    // Password requirements, Terms link, and privacy link visible; checkboxes start unchecked
    expect(screen.getByText(/Minimum 8 characters/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Terms of Use/i })[0]).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: /Privacy Notice/i })).toHaveAttribute('href', '/privacy');
    const eligibilityCheckbox = screen.getByLabelText(/I confirm that I am 18 years of age or older/i);
    const policyCheckbox = screen.getByLabelText(/I have read and accept the/i);
    const privacyCheckbox = screen.getByLabelText(/I acknowledge the/i);
    const optionalSyncCheckbox = screen.getByLabelText(/Enable cross-device cloud synchronization/i);
    expect(eligibilityCheckbox).not.toBeChecked();
    expect(policyCheckbox).not.toBeChecked();
    expect(privacyCheckbox).not.toBeChecked();
    expect(optionalSyncCheckbox).not.toBeChecked();

    const submitBtn = screen.getByRole('button', { name: /Create account & verify/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'student@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Create password'), {
      target: { value: 'correct horse battery' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'correct horse battery' },
    });

    // Still disabled until Turnstile emits token
    expect(submitBtn).toBeDisabled();

    act(() => turnstileApi.emitToken('signup-token-1'));
    expect(submitBtn).not.toBeDisabled();

    // Submitting without 18+ eligibility confirmation shows accessible alert and does not call signUp
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/18 years of age or older/i);
    expect(supabaseMock.auth.signUp).not.toHaveBeenCalled();

    fireEvent.click(eligibilityCheckbox);
    expect(eligibilityCheckbox).toBeChecked();

    // Submitting without accepting required Terms shows accessible alert and does not call signUp
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/accept the Terms of Use/i);
    expect(supabaseMock.auth.signUp).not.toHaveBeenCalled();

    // Accepting required Terms and Privacy Notice (while leaving optional cloud sync unchecked) permits submission
    fireEvent.click(policyCheckbox);
    fireEvent.click(privacyCheckbox);
    expect(policyCheckbox).toBeChecked();
    expect(privacyCheckbox).toBeChecked();
    expect(optionalSyncCheckbox).not.toBeChecked();

    // Slow signUp to test duplicate submission guard
    let resolveSignUp;
    supabaseMock.auth.signUp.mockImplementationOnce(
      () => new Promise((res) => { resolveSignUp = res; })
    );

    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);
    await waitFor(() => expect(supabaseMock.auth.signUp).toHaveBeenCalledTimes(1));
    expect(supabaseMock.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'student@example.com',
        options: expect.objectContaining({ captchaToken: 'signup-token-1' }),
      })
    );

    await act(async () => {
      resolveSignUp({
        data: { user: { id: 'u-new' }, session: null },
        error: null,
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/Account pending verification/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Resend code in 60s/i })).toBeDisabled();
    });
  });

  it('keeps public registration disabled when VITE_AUTH_SIGNUP_ENABLED is false while LoginPage works with Turnstile', async () => {
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'false');
    renderWithAppProviders(
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div data-testid="dash-ok">Dashboard</div>} />
      </Routes>,
      ['/signup']
    );

    expect(screen.getByText(/New account registration is currently closed/i)).toBeInTheDocument();
    expect(turnstileApi.render).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('link', { name: /Go to Sign in/i }));
    await waitFor(() => expect(turnstileApi.render).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('signup-unavailable-notice')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'learner@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse battery' },
    });

    act(() => turnstileApi.emitToken('login-token-1'));
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    await waitFor(() => {
      expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'learner@example.com',
        password: 'correct horse battery',
        options: { captchaToken: 'login-token-1' },
      });
    });
  });

  it('prevents OTP login account creation, resets Turnstile on error, and handles rate limits', async () => {
    supabaseMock.auth.signInWithOtp.mockResolvedValueOnce({
      error: { status: 429, message: 'Email rate limit exceeded' },
    });

    renderWithAppProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      ['/login']
    );

    await waitFor(() => expect(turnstileApi.render).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('tab', { name: /Email OTP/i }));
    await waitFor(() => expect(turnstileApi.render).toHaveBeenCalledTimes(2));
    expect(turnstileApi.remove).toHaveBeenCalledTimes(1);
    expect(turnstileApi.getLatestOpts().action).toBe('login_otp');

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'learner@example.com' },
    });
    act(() => turnstileApi.emitToken('otp-login-tok-1'));
    fireEvent.click(screen.getByRole('button', { name: /Send verification code/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Too many verification attempts/i);
    });
    expect(supabaseMock.auth.signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'learner@example.com',
        options: expect.objectContaining({
          shouldCreateUser: false,
          captchaToken: 'otp-login-tok-1',
        }),
      })
    );
    // Token is consumed and reset so a second submission cannot reuse spent token
    expect(screen.getByRole('button', { name: /Send verification code/i })).toBeDisabled();
  });

  it('enforces Turnstile on ForgotPasswordPage and resets token after submission', async () => {
    renderWithAppProviders(
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Routes>,
      ['/forgot-password']
    );

    await waitFor(() => expect(turnstileApi.render).toHaveBeenCalledTimes(1));

    const submitBtn = screen.getByRole('button', { name: /Send recovery email/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Verified email address/i), {
      target: { value: 'learner@example.com' },
    });
    act(() => turnstileApi.emitToken('recovery-tok-1'));
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/If an account exists for that email address, password recovery instructions have been sent/i)
      ).toBeInTheDocument();
    });
    expect(supabaseMock.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'learner@example.com',
      expect.objectContaining({ captchaToken: 'recovery-tok-1' })
    );
    expect(submitBtn).toBeDisabled();
  });

  it('enforces Turnstile for OTP resend after 60s cooldown on VerifyPage', async () => {
    const onResend = vi.fn().mockResolvedValue(true);
    const { unmount } = renderWithAppProviders(
      <OTPInput
        contact="learner@example.com"
        onVerify={vi.fn()}
        onResend={onResend}
        resendCooldownSeconds={0}
      />
    );

    await waitFor(() => expect(turnstileApi.render).toHaveBeenCalledTimes(1));
    const resendBtn = screen.getByRole('button', { name: /Resend code/i });
    expect(resendBtn).toBeDisabled();

    act(() => turnstileApi.emitToken('resend-tok-1'));
    expect(resendBtn).not.toBeDisabled();
    fireEvent.click(resendBtn);

    await waitFor(() => expect(onResend).toHaveBeenCalledWith('resend-tok-1'));
    unmount();

    // VerifyPage wires resend token through to supabase.auth.resend
    renderWithAppProviders(
      <Routes>
        <Route path="/verify" element={<VerifyPage />} />
      </Routes>,
      [{ pathname: '/verify', state: { contact: 'learner@example.com', type: 'signup' } }]
    );
    expect(screen.getByRole('button', { name: /Resend code in 60s/i })).toBeDisabled();
  });

  it('enforces Turnstile in AccountSecurityPage re-verification panel', async () => {
    const { session } = enableMockAuthSession({ userId: 'u-sec', email: 'sec@example.com' });
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'true');
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);
    supabaseMock.auth.getSession.mockResolvedValue({ data: { session }, error: null });
    setSupabaseClientForTests(supabaseMock);

    renderWithAppProviders(
      <Routes>
        <Route path="/account/security" element={<AccountSecurityPage />} />
      </Routes>,
      ['/account/security']
    );

    const toggleReauth = await screen.findByRole('button', { name: /Re-verify identity before deletion/i });
    fireEvent.click(toggleReauth);

    await waitFor(() => expect(turnstileApi.render).toHaveBeenCalledTimes(1));
    const otpBtn = screen.getByRole('button', { name: /Send 6-digit verification code/i });
    expect(otpBtn).toBeDisabled();

    act(() => turnstileApi.emitToken('reauth-tok-1'));
    expect(otpBtn).not.toBeDisabled();
    fireEvent.click(otpBtn);

    await waitFor(() => {
      expect(supabaseMock.auth.signInWithOtp).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'sec@example.com',
          options: expect.objectContaining({ shouldCreateUser: false, captchaToken: 'reauth-tok-1' }),
        })
      );
    });
  });

  it('fails closed in UI when CAPTCHA is misconfigured', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
    renderWithAppProviders(
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
      </Routes>,
      ['/signup']
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/not properly configured/i);
    expect(screen.getByRole('button', { name: /Create account & verify/i })).toBeDisabled();
    expect(turnstileApi.render).not.toHaveBeenCalled();
  });

  it('preserves ProtectedRoute redirect safety and PrivacyPage Turnstile/SMTP disclosures', () => {
    renderWithAppProviders(
      <Routes>
        <Route
          path="/workspace/sorting/bubble-sort"
          element={
            <ProtectedRoute>
              <div>Protected Workspace</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>,
      ['/workspace/sorting/bubble-sort']
    );

    expect(screen.queryByText('Protected Workspace')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Sign in to AlgoLens/i })).toBeInTheDocument();

    cleanup();
    renderWithAppProviders(
      <Routes>
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>,
      ['/privacy']
    );

    expect(screen.getByText(/Bot Protection \(Cloudflare Turnstile\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Transactional Emails, Data Export & Account Deletion/i)).toBeInTheDocument();
    expect(screen.getByText(/algolens\.5\.0@gmail\.com/i)).toBeInTheDocument();
  });

  it('displays v5.0.1 app version, surfaces AuthLayout SW update prompt, and waits for controllerchange before reload', async () => {
    renderWithAppProviders(<AboutPage />);
    expect(screen.getByText(/About AlgoLens • v5\.0\.1/i)).toBeInTheDocument();
    expect(screen.getByText(/Standalone Libraries \(v5\.0\.0\)/i)).toBeInTheDocument();
    cleanup();

    const listeners = new Map();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        addEventListener: vi.fn((evt, cb) => listeners.set(evt, cb)),
        removeEventListener: vi.fn((evt) => listeners.delete(evt)),
      },
    });
    const reloadSpy = vi.fn();
    const origLocation = window.location;
    delete window.location;
    window.location = { ...origLocation, reload: reloadSpy };

    try {
      const postMessage = vi.fn();
      const fakeReg = { waiting: { postMessage } };
      expect(activateServiceWorkerUpdateAndReload(fakeReg, { fallbackMs: 5000 })).toBe(true);
      expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
      expect(reloadSpy).not.toHaveBeenCalled();

      listeners.get('controllerchange')?.();
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    } finally {
      window.location = origLocation;
    }

    vi.spyOn(swPolicy, 'registerAppServiceWorker').mockImplementation(async ({ onUpdateAvailable }) => {
      onUpdateAvailable?.({ waiting: { postMessage: vi.fn() } });
      return { supported: true };
    });

    renderWithAppProviders(
      <AuthLayout title="Sign in" subtitle="Test">
        <div>Form</div>
      </AuthLayout>
    );
    await waitFor(() => {
      expect(screen.getByText(/newer version of AlgoLens is ready/i)).toBeInTheDocument();
    });
  });
});
