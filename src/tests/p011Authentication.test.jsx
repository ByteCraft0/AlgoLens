import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  evaluatePasswordStrength,
  maskEmail,
  maskPhoneNumber,
  normalizeEmail,
  normalizeOtpToken,
  sanitizeDisplayName,
  sanitizeReturnTo,
  validateDisplayName,
  validateEmail,
} from '../auth/authValidation.js';
import { buildHashAuthRedirect, getAuthMethodConfig, getPrivacyContact } from '../auth/authConfig.js';
import {
  normalizeAuthError,
  parseAuthCallbackFromUrl,
  processAuthCallback,
  reauthenticateSessionWithPassword,
  requestEmailOtp,
  requestSessionReauthOtp,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  verifyOtpCode,
} from '../auth/authService.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import { OTPInput } from '../components/auth/OTPInput.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { SignupPage } from '../pages/SignupPage.jsx';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage.jsx';
import { AccountSettingsPage } from '../pages/AccountSettingsPage.jsx';
import { ResetPasswordPage } from '../pages/ResetPasswordPage.jsx';
import { PrivacyPage } from '../pages/PrivacyPage.jsx';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';

function renderWithProviders(ui, initialEntries = ['/login']) {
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

describe('P01.1 Authentication Validation & Security Contracts', () => {
  it('normalizes and validates email addresses accurately', () => {
    expect(normalizeEmail('  Aditya@Example.COM ')).toBe('aditya@example.com');
    expect(validateEmail('aditya@example.com').valid).toBe(true);
    expect(validateEmail('not-an-email').valid).toBe(false);
    expect(validateEmail('').valid).toBe(false);
  });

  it('sanitizes Unicode display names safely and strips control characters', () => {
    expect(sanitizeDisplayName('  Aditya   Verma  ')).toBe('Aditya Verma');
    expect(sanitizeDisplayName('José   García')).toBe('José García');
    expect(sanitizeDisplayName('आदित्य')).toBe('आदित्य');
    expect(sanitizeDisplayName('Test\u0000\u202EName')).toBe('TestName');
    expect(validateDisplayName('', { required: true }).valid).toBe(false);
    expect(validateDisplayName('A'.repeat(81)).name.length).toBe(80);
  });

  it('evaluates password strength locally and permits long passphrases', () => {
    expect(evaluatePasswordStrength('short').valid).toBe(false);
    expect(evaluatePasswordStrength('password123').valid).toBe(false);
    const passphrase = evaluatePasswordStrength('correct horse battery staple');
    expect(passphrase.valid).toBe(true);
    expect(passphrase.score).toBeGreaterThanOrEqual(3);
  });

  it('prevents open-redirect vulnerabilities in sanitizeReturnTo', () => {
    expect(sanitizeReturnTo('/workspace/graphs/dijkstra')).toBe('/workspace/graphs/dijkstra');
    expect(sanitizeReturnTo('//evil.example.com')).toBe('/');
    expect(sanitizeReturnTo('https://evil.example.com')).toBe('/');
    expect(sanitizeReturnTo('javascript:alert(1)')).toBe('/');
    expect(sanitizeReturnTo('/login')).toBe('/');
    expect(sanitizeReturnTo('/login?returnTo=/dashboard')).toBe('/');
    expect(sanitizeReturnTo('/signup#hash')).toBe('/');
    expect(sanitizeReturnTo('/\\evil.example.com')).toBe('/');
    expect(sanitizeReturnTo('/auth/callback')).toBe('/');
  });

  it('masks emails and legacy phone numbers for private UI and export surfaces', () => {
    expect(maskEmail('aditya@example.com')).toBe('a•••a@example.com');
    expect(maskPhoneNumber('+919876543210')).toBe('+919 ••••••3210');
  });

  it('parses PKCE and recovery callbacks without confusing HashRouter routes', () => {
    expect(parseAuthCallbackFromUrl('https://algolens.dev/#/workspace/sorting/bubble-sort')).toEqual({
      hasCallback: false,
      code: null,
      tokenHash: null,
      type: null,
      accessToken: null,
      refreshToken: null,
      error: null,
      hashRoute: '/workspace/sorting/bubble-sort',
    });

    const pkce = parseAuthCallbackFromUrl('https://algolens.dev/?code=abc123&type=recovery#/auth/callback');
    expect(pkce.hasCallback).toBe(true);
    expect(pkce.code).toBe('abc123');
    expect(pkce.type).toBe('recovery');

    const implicit = parseAuthCallbackFromUrl('https://algolens.dev/#access_token=tok&refresh_token=ref&type=recovery');
    expect(implicit.hasCallback).toBe(true);
    expect(implicit.accessToken).toBe('tok');
    expect(implicit.type).toBe('recovery');

    const hashErr = parseAuthCallbackFromUrl('https://algolens.dev/#/auth/callback?error=access_denied&error_description=Link+expired');
    expect(hashErr.hasCallback).toBe(true);
    expect(hashErr.hashRoute).toBe('/auth/callback');
    expect(hashErr.error).toBe('Link expired');

    vi.stubEnv('VITE_AUTH_REDIRECT_URL', 'https://bytecraft0.github.io/AlgoLens/');
    expect(buildHashAuthRedirect('/reset-password')).toBe('https://bytecraft0.github.io/AlgoLens/#/reset-password');
    vi.unstubAllEnvs();
  });

  it('normalizes Supabase error responses safely without stack traces', () => {
    expect(normalizeAuthError({ status: 429, message: 'Rate limit exceeded' })).toMatch(/Too many/i);
    expect(normalizeAuthError({ message: 'Token has expired or is invalid' })).toMatch(/expired/i);
    expect(normalizeAuthError({ message: 'Invalid login credentials' })).toMatch(/Incorrect/i);
  });
});

describe('P01.1 Auth Service Integration (Mocked Supabase Client)', () => {
  let mockAuth;

  beforeEach(() => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', 'true');

    vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    mockAuth = {
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      signInWithOtp: vi.fn(),
      verifyOtp: vi.fn(),
      resend: vi.fn(),
      exchangeCodeForSession: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    };

    setSupabaseClientForTests({ auth: mockAuth });
  });

  afterEach(() => {
    setSupabaseClientForTests(null);
    vi.unstubAllEnvs();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('handles email password signup with verification requirement', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: { user: { id: 'u-1' }, session: null },
      error: null,
    });

    const res = await signUpWithEmailPassword({
      email: 'Aditya@Example.com',
      password: 'correct horse battery',
      displayName: 'Aditya',
      staySignedIn: false,
      eligibilityConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    });

    expect(res.needsVerification).toBe(true);
    expect(res.contact).toBe('aditya@example.com');
    expect(mockAuth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'aditya@example.com',
        options: expect.objectContaining({
          data: expect.objectContaining({
            display_name: 'Aditya',
            eligibility_confirmed: true,
            terms_accepted: true,
            privacy_acknowledged: true,
          }),
        }),
      })
    );
  });

  it('prevents silent account creation on login OTP requests (shouldCreateUser: false)', async () => {
    mockAuth.signInWithOtp.mockResolvedValue({ error: null });

    await requestEmailOtp({
      email: 'learner@example.com',
      shouldCreateUser: false,
      staySignedIn: false,
    });

    expect(mockAuth.signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'learner@example.com',
        options: expect.objectContaining({ shouldCreateUser: false }),
      })
    );
  });

  it('surfaces unconfirmed email during password login as verification required', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Email not confirmed' },
    });

    const res = await signInWithEmailPassword({
      email: 'pending@example.com',
      password: 'valid-password-123',
    });

    expect(res.needsVerification).toBe(true);
    expect(res.verifyType).toBe('signup');
  });

  it('verifies 6-digit OTP and surfaces invalid/expired OTP errors', async () => {
    mockAuth.verifyOtp.mockResolvedValueOnce({
      data: { user: { id: 'u-1' }, session: { access_token: 'a', user: { id: 'u-1' } } },
      error: null,
    });

    const ok = await verifyOtpCode({
      channel: 'email',
      contact: 'learner@example.com',
      token: '123456',
      type: 'email',
    });
    expect(ok.session.user.id).toBe('u-1');

    mockAuth.verifyOtp.mockResolvedValueOnce({
      data: null,
      error: { message: 'Token has expired' },
    });

    await expect(
      verifyOtpCode({
        channel: 'email',
        contact: 'learner@example.com',
        token: '000000',
        type: 'email',
      })
    ).rejects.toThrow(/expired/i);
  });

  it('processes PKCE recovery code exchanges safely', async () => {
    mockAuth.exchangeCodeForSession.mockResolvedValue({
      data: { session: { user: { id: 'u-rec' } } },
      error: null,
    });
    window.history.replaceState(null, '', '/?code=pkce-code-123&type=recovery#/auth/callback');
    const outcome = await processAuthCallback();
    expect(outcome.handled).toBe(true);
    expect(outcome.nextRoute).toBe('/reset-password');
    expect(mockAuth.exchangeCodeForSession).toHaveBeenCalledWith('pkce-code-123');
  });

  it('never persists plaintext passwords in localStorage, sessionStorage, or URL after auth flows', async () => {
    const secretPass = 'correct horse battery staple 99!';
    mockAuth.signUp.mockResolvedValue({
      data: { user: { id: 'u-sec', user_metadata: { display_name: 'Aditya' } }, session: null },
      error: null,
    });
    mockAuth.signInWithPassword.mockResolvedValue({
      data: {
        user: { id: 'u-sec', email: 'aditya@example.com' },
        session: { access_token: 'tok-123', user: { id: 'u-sec' } },
      },
      error: null,
    });

    await signUpWithEmailPassword({
      email: 'aditya@example.com',
      password: secretPass,
      displayName: 'Aditya',
      eligibilityConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    await signInWithEmailPassword({
      email: 'aditya@example.com',
      password: secretPass,
    });

    for (const store of [localStorage, sessionStorage]) {
      for (let i = 0; i < store.length; i += 1) {
        const k = store.key(i);
        expect(store.getItem(k)).not.toContain(secretPass);
      }
    }
    expect(window.location.href).not.toContain(secretPass);
  });

  it('supports password and passwordless OTP session reauthentication without creating accounts', async () => {
    mockAuth.signInWithOtp.mockResolvedValue({ error: null });
    const otpRes = await requestSessionReauthOtp({
      user: { id: 'u-pwless', email: 'pwless@example.com' },
    });
    expect(otpRes.channel).toBe('email');
    expect(mockAuth.signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'pwless@example.com',
        options: expect.objectContaining({ shouldCreateUser: false }),
      })
    );

    mockAuth.signInWithPassword.mockResolvedValueOnce({
      data: { user: { id: 'u-other' }, session: { user: { id: 'u-other' } } },
      error: null,
    });
    await expect(
      reauthenticateSessionWithPassword({
        user: { id: 'u-1', email: 'u1@example.com' },
        password: 'correct horse battery',
      })
    ).rejects.toThrow(/mismatch/i);
  });
});

describe('P01.1 Auth UI Components & Pages', () => {
  afterEach(() => {
    setSupabaseClientForTests(null);
    vi.unstubAllEnvs();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('toggles PasswordField visibility and shows local strength feedback', () => {
    render(
      <PasswordField
        label="Create password"
        value="correct horse battery"
        onChange={() => {}}
        showStrength
      />
    );
    const input = screen.getByLabelText('Create password');
    expect(input).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /show create password/i }));
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByText(/Strength:/)).toBeInTheDocument();
  });

  it('handles OTP paste, masked contact, and duplicate submission prevention', async () => {
    const onVerify = vi.fn(() => new Promise((resolve) => setTimeout(resolve, 40)));
    render(
      <OTPInput
        channel="email"
        contact="aditya@example.com"
        onVerify={onVerify}
        onResend={vi.fn()}
      />
    );

    expect(screen.getByText(/a•••a@example.com/)).toBeInTheDocument();
    const input = screen.getByLabelText('6-digit verification code');
    fireEvent.change(input, { target: { value: '12a34b56' } });
    expect(normalizeOtpToken('12a34b56')).toBe('123456');

    const submit = screen.getByRole('button', { name: /verify and continue/i });
    fireEvent.click(submit);
    fireEvent.click(submit);
    await waitFor(() => expect(onVerify).toHaveBeenCalledTimes(1));
  });

  it('renders honest unavailable state on LoginPage without guest fallback when Supabase is not configured', () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    renderWithProviders(<LoginPage />);
    expect(screen.getByText(/Authentication service is not configured/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Continue as guest/i })).not.toBeInTheDocument();
  });

  it('does not present a placeholder privacy email as an owner contact', () => {
    vi.stubEnv('VITE_PRIVACY_CONTACT', '');
    expect(getPrivacyContact()).toBe('');
    renderWithProviders(<PrivacyPage />, ['/privacy']);
    expect(screen.getByText(/privacy contact has not been configured/i)).toBeInTheDocument();
    expect(screen.queryByText(/privacy@example\.invalid/i)).not.toBeInTheDocument();
  });

  it('renders email-exclusive authentication UI without phone, country-code, or SMS controls', () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');

    expect(getAuthMethodConfig()).toEqual({
      configured: true,
      emailEnabled: true,
      signupEnabled: true,
    });

    const loginView = renderWithProviders(<LoginPage />);
    expect(screen.getByRole('tab', { name: /^Password$/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Email OTP/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Mobile number/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Country code/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/SMS sign-in is currently unavailable/i)).not.toBeInTheDocument();
    loginView.unmount();

    const forgotView = renderWithProviders(<ForgotPasswordPage />, ['/forgot-password']);
    expect(screen.getByLabelText(/Email address/i)).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Mobile number/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Country code/i)).not.toBeInTheDocument();
    forgotView.unmount();

    const signupView = renderWithProviders(<SignupPage />, ['/signup']);
    expect(screen.getByLabelText(/Email address/i)).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Mobile number/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Country code/i)).not.toBeInTheDocument();
    signupView.unmount();

    renderWithProviders(<AccountSettingsPage />, ['/settings']);
    expect(screen.queryByText(/Update mobile number/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Country code/i)).not.toBeInTheDocument();
  });

  it('restricts public registration on SignupPage by default and validates password mismatch when enabled', () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', '');

    const { unmount } = renderWithProviders(<SignupPage />);
    expect(screen.getByText(/New account registration is currently closed/i)).toBeInTheDocument();
    unmount();

    vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    renderWithProviders(<SignupPage />);
    fireEvent.change(screen.getByLabelText('Create password'), {
      target: { value: 'correct horse battery' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'different password' },
    });
    expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();
  });

  it('requires verified session on ResetPasswordPage', () => {
    renderWithProviders(<ResetPasswordPage />, ['/reset-password']);
    expect(screen.getByText(/Verified recovery session required/i)).toBeInTheDocument();
  });
});
