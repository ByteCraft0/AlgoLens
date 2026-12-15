import fs from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validatePublicBuildConfig } from '../../scripts/public-build-config.mjs';
import { getAuthMethodConfig } from '../auth/authConfig.js';
import { signUpWithEmailPassword, signUpWithEmailOtp, requestEmailOtp } from '../auth/authService.js';
import { isCacheableRequestPolicy } from '../offline/swPolicy.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('public release configuration', () => {
  it('keeps Java workspaces available and rejects a cached or injected ready state in production', async () => {
    vi.stubEnv('DEV', false);
    vi.resetModules();
    const { getLanguageCapabilities } = await import('../execution/languageCapabilities.js');
    const { createLocalJavaAdapter } = await import('../execution/adapters/localJavaAdapter.js');
    const { createRuntimeManager } = await import('../execution/runtimes/runtimeManager.js');
    const id = 'java-teavm';
    const manager = createRuntimeManager();
    manager.setPhase(id, 'ready');
    expect(manager.getState(id).status).toBe('unavailable');
    await expect(manager.installRuntime(id)).rejects.toThrow();
    await expect(manager.loadVerifiedAssets(id)).rejects.toThrow();
    expect(getLanguageCapabilities({ runtimeStates: { [id]: { status: 'ready' } } }).java)
      .toMatchObject({ editingAvailable: true, executable: true, supportsSubmission: true, runtimeId: 'educational-java' });
    const createJavaWorker = vi.fn();
    const adapter = createLocalJavaAdapter({ runtimeManager: { getState: () => ({ status: 'ready' }) }, createJavaWorker });
    const result = await adapter.execute({ sourceFiles: [{ name: 'Main.java', content: '' }] });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/restricted/i);
    expect(createJavaWorker).not.toHaveBeenCalled();
    manager.dispose();
  });

  it('blocks both signup paths and creating users through login OTP when contact or email is unavailable', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://unit.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', 'true');
    for (const contact of ['', 'not-an-email', 'privacy@example.invalid']) {
      vi.stubEnv('VITE_PRIVACY_CONTACT', contact);
      expect(getAuthMethodConfig().signupEnabled).toBe(false);
    }
    await expect(signUpWithEmailPassword({})).rejects.toThrow(/closed/);
    await expect(signUpWithEmailOtp({})).rejects.toThrow(/closed/);
    await expect(requestEmailOtp({ shouldCreateUser: true })).rejects.toThrow(/closed/);
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    expect(getAuthMethodConfig().signupEnabled).toBe(true);
    vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', 'false');
    expect(getAuthMethodConfig()).toMatchObject({ emailEnabled: false, signupEnabled: false });
  });

  it('refuses privileged or unrecognized public build inputs before bundling', () => {
    const jwt = role => ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ role })).toString('base64url'), 'fixture'].join('.');
    expect(() => validatePublicBuildConfig({ VITE_SUPABASE_ANON_KEY: jwt('anon') })).not.toThrow();
    for (const env of [{ VITE_SUPABASE_ANON_KEY: jwt('service_role') },
      { VITE_PRIVACY_CONTACT: 'sb_secret_fixture' }, { VITE_SERVER_TOKEN: 'fixture' },
      { VITE_SUPABASE_PUBLISHABLE_KEY: 'opaque-unknown-key' }]) {
      expect(() => validatePublicBuildConfig(env)).toThrow();
    }
  });

  it('replaces inherited headers on the canonical sandbox paths and explicit HTML paths', () => {
    const rules = fs.readFileSync('public/_headers', 'utf8').trim().split(/\r?\n\s*\r?\n/);
    function headers(path) {
      const result = {};
      for (const rule of rules) {
        const [pattern, ...fields] = rule.split(/\r?\n/);
        if (pattern !== '/*' && pattern !== path) continue;
        for (const line of fields.map(s => s.trim())) {
          if (line.startsWith('! ')) delete result[line.slice(2)];
          else {
            const i = line.indexOf(': ');
            const key = line.slice(0, i);
            result[key] = [result[key], line.slice(i + 2)].filter(Boolean).join(', ');
          }
        }
      }
      return result;
    }
    expect(headers('/')['Content-Security-Policy']).not.toContain("'unsafe-eval'");
    expect(headers('/')['X-Frame-Options']).toBe('DENY');
    for (const language of ['java', 'python']) {
      for (const suffix of ['', '.html']) {
        const result = headers('/sandboxes/' + language + '-sandbox' + suffix);
        expect(result['X-Frame-Options']).toBe('SAMEORIGIN');
        const csp = result['Content-Security-Policy'];
        expect(csp).not.toContain(',');
        expect(csp).toContain("connect-src 'none'");
        expect(csp.includes("'unsafe-eval'")).toBe(language === 'java');
      }
    }
    expect(isCacheableRequestPolicy({ origin: 'https://fixture.test', url: '/?code=unit', mode: 'navigate' })).toBe(false);
  });
});
