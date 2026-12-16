import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { validatePublicBuildConfig } from '../../scripts/public-build-config.mjs';
import {
  TURNSTILE_TEST_SITE_KEYS,
  getCaptchaConfig,
  getTurnstileSiteKey,
  isTurnstileTestSiteKey,
  isValidTurnstileSiteKey,
} from '../auth/captchaConfig.js';
import {
  loadTurnstileApi,
  resetTurnstileLoaderForTests,
  setTurnstileApiForTests,
} from '../auth/turnstileLoader.js';
import {
  normalizeAuthError,
  reauthenticateSessionWithPassword,
  requestEmailOtp,
  requestPasswordResetEmail,
  requestSessionReauthOtp,
  resendVerificationCode,
  signInWithEmailPassword,
  signUpWithEmailOtp,
  signUpWithEmailPassword,
  updateAccountEmail,
  updateAccountPassword,
  verifyOtpCode,
} from '../auth/authService.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import { SW_CACHE_NAME } from '../offline/swPolicy.js';

function parseHeadersFile() {
  const rules = fs.readFileSync('public/_headers', 'utf8').trim().split(/\r?\n\s*\r?\n/);
  const map = {};
  for (const rule of rules) {
    const [pattern, ...lines] = rule.split(/\r?\n/);
    const current = { ...(map['/*'] || {}) };
    if (pattern !== '/*') {
      // Apply overrides sequentially from /*
    }
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('! ')) {
        delete current[line.slice(2)];
      } else {
        const idx = line.indexOf(': ');
        const key = line.slice(0, idx);
        const val = line.slice(idx + 2);
        current[key] = current[key] ? `${current[key]}, ${val}` : val;
      }
    }
    map[pattern] = current;
  }
  return map;
}

describe('v5.0.1 Turnstile Configuration & Public Build Validation', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetTurnstileLoaderForTests();
  });

  it('defaults to disabled when neither flag nor site key is configured', () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', '');
    expect(getCaptchaConfig()).toEqual({
      enabled: false,
      configured: false,
      misconfigured: false,
      siteKey: '',
      isTestKey: false,
      error: null,
    });
  });

  it('supports explicit rollout disable flag even when site key is present', () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'false');
    expect(getCaptchaConfig().enabled).toBe(false);
    expect(getCaptchaConfig().misconfigured).toBe(false);
  });

  it('enables Turnstile automatically when site key is configured and flag is omitted', () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', '');
    expect(getTurnstileSiteKey()).toBe(TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);
    expect(isTurnstileTestSiteKey(TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES)).toBe(true);
    expect(getCaptchaConfig()).toEqual({
      enabled: true,
      configured: true,
      misconfigured: false,
      siteKey: TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES,
      isTestKey: true,
      error: null,
    });
  });

  it('fails closed when CAPTCHA is enabled with missing or malformed site key or invalid flag', () => {
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'true');
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
    expect(getCaptchaConfig()).toMatchObject({
      enabled: true,
      configured: false,
      misconfigured: true,
    });

    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'bad key with spaces');
    expect(getCaptchaConfig().misconfigured).toBe(true);
    expect(isValidTurnstileSiteKey('sb_secret_1234567890')).toBe(false);

    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'invalid-flag');
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);
    expect(getCaptchaConfig().misconfigured).toBe(true);
  });

  it('validates public Turnstile build env vars without permitting secrets or unknown keys', () => {
    expect(() =>
      validatePublicBuildConfig({
        VITE_TURNSTILE_SITE_KEY: TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES,
        VITE_AUTH_CAPTCHA_ENABLED: 'true',
      })
    ).not.toThrow();

    expect(() =>
      validatePublicBuildConfig({
        VITE_TURNSTILE_SECRET_KEY: '0x4AAAAAAA_secret',
      })
    ).toThrow();

    expect(() =>
      validatePublicBuildConfig({
        VITE_AUTH_CAPTCHA_ENABLED: 'maybe',
      })
    ).toThrow();

    expect(() =>
      validatePublicBuildConfig({
        VITE_TURNSTILE_SITE_KEY: 'invalid key!',
      })
    ).toThrow();
  });
});

describe('v5.0.1 Turnstile Script Loader Lifecycle', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    delete window.turnstile;
    resetTurnstileLoaderForTests();
  });

  afterEach(() => {
    delete window.turnstile;
    resetTurnstileLoaderForTests();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('injects a single script tag and resolves when window.__algolensTurnstileOnLoad fires', async () => {
    const mockTurnstile = { render: vi.fn(), reset: vi.fn(), remove: vi.fn() };

    const p1 = loadTurnstileApi();
    const p2 = loadTurnstileApi();
    const scripts = document.querySelectorAll('script[data-algolens-turnstile="true"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toContain('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');

    window.turnstile = mockTurnstile;
    window.__algolensTurnstileOnLoad();

    await expect(p1).resolves.toBe(mockTurnstile);
    await expect(p2).resolves.toBe(mockTurnstile);
  });

  it('clears failed load state on script error so retries can recover', async () => {
    const p1 = loadTurnstileApi();
    const script = document.querySelector('script[data-algolens-turnstile="true"]');
    script.dispatchEvent(new Event('error'));
    await expect(p1).rejects.toThrow(/Unable to load security verification widget/i);

    const mockTurnstile = { render: vi.fn(), reset: vi.fn(), remove: vi.fn() };
    const p2 = loadTurnstileApi();
    expect(document.querySelectorAll('script[data-algolens-turnstile="true"]')).toHaveLength(1);
    window.turnstile = mockTurnstile;
    window.__algolensTurnstileOnLoad();
    await expect(p2).resolves.toBe(mockTurnstile);
  });

  it('supports test API override cleanly', async () => {
    const override = { render: vi.fn(), reset: vi.fn(), remove: vi.fn() };
    setTurnstileApiForTests(override);
    await expect(loadTurnstileApi()).resolves.toBe(override);
    expect(document.querySelectorAll('script[data-algolens-turnstile="true"]')).toHaveLength(0);
  });
});

describe('v5.0.1 Auth Service CAPTCHA Enforcement & SDK Parameters', () => {
  let mockAuth;

  beforeEach(() => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', 'true');
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'true');
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);

    mockAuth = {
      signUp: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' }, session: null }, error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({
        data: { user: { id: 'u1', email: 'learner@example.com' }, session: { access_token: 'tok' } },
        error: null,
      }),
      signInWithOtp: vi.fn().mockResolvedValue({ data: {}, error: null }),
      verifyOtp: vi.fn().mockResolvedValue({
        data: { user: { id: 'u1' }, session: { access_token: 'tok' } },
        error: null,
      }),
      resend: vi.fn().mockResolvedValue({ data: {}, error: null }),
      resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
      updateUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }),
    };
    setSupabaseClientForTests({ auth: mockAuth });
  });

  afterEach(() => {
    setSupabaseClientForTests(null);
    vi.unstubAllEnvs();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('refuses to call Supabase without a Turnstile token when CAPTCHA is enabled', async () => {
    const user = { id: 'u1', email: 'learner@example.com' };
    await expect(
      signUpWithEmailPassword({
        email: user.email,
        password: 'correct horse battery',
        eligibilityConfirmed: true,
        termsAccepted: true,
        privacyAcknowledged: true,
      })
    ).rejects.toThrow(/security verification/i);
    await expect(
      signUpWithEmailOtp({
        email: user.email,
        eligibilityConfirmed: true,
        termsAccepted: true,
        privacyAcknowledged: true,
      })
    ).rejects.toThrow(/security verification/i);
    await expect(
      signInWithEmailPassword({ email: user.email, password: 'correct horse battery' })
    ).rejects.toThrow(/security verification/i);
    await expect(requestEmailOtp({ email: user.email })).rejects.toThrow(/security verification/i);
    await expect(resendVerificationCode({ contact: user.email, type: 'signup' })).rejects.toThrow(
      /security verification/i
    );
    await expect(requestPasswordResetEmail({ email: user.email })).rejects.toThrow(
      /security verification/i
    );
    await expect(
      reauthenticateSessionWithPassword({ user, password: 'correct horse battery' })
    ).rejects.toThrow(/security verification/i);
    await expect(requestSessionReauthOtp({ user })).rejects.toThrow(/security verification/i);

    expect(mockAuth.signUp).not.toHaveBeenCalled();
    expect(mockAuth.signInWithPassword).not.toHaveBeenCalled();
    expect(mockAuth.signInWithOtp).not.toHaveBeenCalled();
    expect(mockAuth.resend).not.toHaveBeenCalled();
    expect(mockAuth.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it('fails closed on auth operations when CAPTCHA is enabled but misconfigured', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
    await expect(
      signInWithEmailPassword({
        email: 'learner@example.com',
        password: 'correct horse battery',
        captchaToken: 'unused-token',
      })
    ).rejects.toThrow(/not properly configured/i);
    expect(mockAuth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('passes fresh captchaToken to every supported Supabase SDK endpoint', async () => {
    const token = 'turnstile-tok-123';
    const user = { id: 'u1', email: 'learner@example.com' };

    await signUpWithEmailPassword({
      email: user.email,
      password: 'correct horse battery',
      displayName: 'Learner',
      captchaToken: token,
      eligibilityConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    expect(mockAuth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: user.email,
        options: expect.objectContaining({ captchaToken: token }),
      })
    );

    await signUpWithEmailOtp({
      email: user.email,
      displayName: 'Learner',
      captchaToken: token,
      eligibilityConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    expect(mockAuth.signInWithOtp).toHaveBeenLastCalledWith(
      expect.objectContaining({
        email: user.email,
        options: expect.objectContaining({ shouldCreateUser: true, captchaToken: token }),
      })
    );

    await signInWithEmailPassword({
      email: user.email,
      password: 'correct horse battery',
      captchaToken: token,
    });
    expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
      email: user.email,
      password: 'correct horse battery',
      options: { captchaToken: token },
    });

    await requestEmailOtp({ email: user.email, shouldCreateUser: false, captchaToken: token });
    expect(mockAuth.signInWithOtp).toHaveBeenLastCalledWith(
      expect.objectContaining({
        email: user.email,
        options: expect.objectContaining({ shouldCreateUser: false, captchaToken: token }),
      })
    );

    await resendVerificationCode({ contact: user.email, type: 'signup', captchaToken: token });
    expect(mockAuth.resend).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'signup',
        email: user.email,
        options: expect.objectContaining({ captchaToken: token }),
      })
    );

    await resendVerificationCode({ contact: user.email, type: 'email', captchaToken: token });
    expect(mockAuth.signInWithOtp).toHaveBeenLastCalledWith(
      expect.objectContaining({
        email: user.email,
        options: expect.objectContaining({ shouldCreateUser: false, captchaToken: token }),
      })
    );

    await requestPasswordResetEmail({ email: user.email, captchaToken: token });
    expect(mockAuth.resetPasswordForEmail).toHaveBeenCalledWith(
      user.email,
      expect.objectContaining({ captchaToken: token })
    );

    await reauthenticateSessionWithPassword({
      user,
      password: 'correct horse battery',
      captchaToken: token,
    });
    expect(mockAuth.signInWithPassword).toHaveBeenLastCalledWith({
      email: user.email,
      password: 'correct horse battery',
      options: { captchaToken: token },
    });

    await requestSessionReauthOtp({ user, captchaToken: token });
    expect(mockAuth.signInWithOtp).toHaveBeenLastCalledWith(
      expect.objectContaining({
        email: user.email,
        options: expect.objectContaining({ shouldCreateUser: false, captchaToken: token }),
      })
    );

    // Non-captcha endpoints do not invent unsupported captchaToken params
    await verifyOtpCode({ contact: user.email, token: '123456', type: 'email' });
    expect(mockAuth.verifyOtp).toHaveBeenCalledWith({
      email: user.email,
      token: '123456',
      type: 'email',
    });

    await updateAccountPassword({ newPassword: 'new-strong-passphrase' });
    expect(mockAuth.updateUser).toHaveBeenCalledWith({ password: 'new-strong-passphrase' });

    await updateAccountEmail({ newEmail: 'updated@example.com' });
    expect(mockAuth.updateUser).toHaveBeenLastCalledWith(
      { email: 'updated@example.com' },
      expect.objectContaining({ emailRedirectTo: expect.stringContaining('#/auth/callback') })
    );
  });

  it('prevents OTP login enumeration when Supabase rejects unregistered OTP sign-in', async () => {
    mockAuth.signInWithOtp.mockResolvedValueOnce({
      error: { message: 'Signups not allowed for otp' },
    });
    await expect(
      requestEmailOtp({
        email: 'unknown@example.com',
        shouldCreateUser: false,
        captchaToken: 'tok',
      })
    ).rejects.toThrow('Sign-in failed. Check your details and try again.');

    expect(normalizeAuthError({ code: 'captcha_failed', message: 'internal trace' })).toMatch(
      /Security verification failed or expired/i
    );
  });
});

describe('v5.0.1 Cloudflare Pages CSP & Sandbox Isolation', () => {
  it('permits Turnstile only on root script-src and frame-src without weakening sandboxes or using wildcards', () => {
    const headersByRoute = parseHeadersFile();
    const rootCsp = headersByRoute['/*']['Content-Security-Policy'];

    expect(rootCsp).toContain("script-src 'self' 'wasm-unsafe-eval' blob: https://challenges.cloudflare.com;");
    expect(rootCsp).toContain("frame-src 'self' blob: https://challenges.cloudflare.com;");
    expect(rootCsp).toContain("connect-src 'self' https://*.supabase.co wss://*.supabase.co https://cdn.jsdelivr.net;");
    expect(rootCsp).not.toMatch(/(?:^|\s)\*(?:\s|;|$)/);
    expect(rootCsp).not.toMatch(/script-src[^;]*\*/);
    expect(rootCsp).not.toMatch(/frame-src[^;]*\*/);
    expect(rootCsp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(rootCsp).not.toMatch(/script-src[^;]*'unsafe-eval'/);
    expect(headersByRoute['/*']['X-Frame-Options']).toBe('DENY');

    for (const pathKey of [
      '/sandboxes/python-sandbox',
      '/sandboxes/python-sandbox.html',
      '/sandboxes/java-sandbox',
      '/sandboxes/java-sandbox.html',
    ]) {
      const csp = headersByRoute[pathKey]['Content-Security-Policy'];
      expect(csp).toContain("default-src 'none'");
      expect(csp).toContain("connect-src 'none'");
      expect(csp).not.toContain('challenges.cloudflare.com');
      expect(headersByRoute[pathKey]['X-Frame-Options']).toBe('SAMEORIGIN');
    }
  });

  it('maintains consistent v5.0.1 app & SW cache versioning while preserving v5.0.0 standalone libraries', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
    const swSrc = fs.readFileSync('public/sw.js', 'utf8');
    const contracts = JSON.parse(fs.readFileSync('libraries/contracts/algorithms.json', 'utf8'));

    expect(pkg.version).toBe('5.0.1');
    expect(lock.version).toBe('5.0.1');
    expect(lock.packages[''].version).toBe('5.0.1');
    expect(SW_CACHE_NAME).toBe('algolens-shell-v5.0.1');
    expect(swSrc).toContain("const CACHE_NAME = 'algolens-shell-v5.0.1';");
    expect(swSrc).toContain('isHtmlNavigationRequest');
    expect(contracts.version).toBe('5.0.0');
  });
});
