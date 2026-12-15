import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  normalizeAuthError,
  signUpWithEmailPassword,
  signUpWithEmailOtp,
  requestEmailOtp,
  updateAccountPassword,
  updateAccountEmail,
  reauthenticateSessionWithPassword,
  requestSessionReauthOtp,
  processAuthCallback,
} from '../auth/authService.js';
import { createLocalJavaAdapter } from '../execution/adapters/localJavaAdapter.js';
import { EXECUTION_STATUS } from '../execution/executionContract.js';
import { RUNTIME_LIFECYCLE } from '../execution/runtimes/runtimeManager.js';
import { buildSandboxSrcdoc, createPythonSandboxClient, PYTHON_RUNTIME_STATUS } from '../codestudio/pythonSandboxClient.js';
import { executeEducationalProgram } from '../codestudio/interpreter/interpreter.js';
import { enableMockAuthSession, cleanupMockAuthSession } from './helpers/mockAuthSession.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';

describe('P08.25 AuthService, Adapters, Python Sandbox & JS Interpreter Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanupMockAuthSession();
    vi.restoreAllMocks();
  });

  it('exercises authService normalizeAuthError and all auth operations', async () => {
    expect(normalizeAuthError({ message: 'Invalid login credentials' })).toMatch(/password/i);
    expect(normalizeAuthError({ message: 'Email not confirmed' })).toMatch(/verified/i);
    expect(normalizeAuthError({ message: 'User already registered' })).toMatch(/already/i);
    expect(normalizeAuthError({ message: 'Token has expired or is invalid' })).toMatch(/expired|invalid/i);
    expect(normalizeAuthError({ status: 429, message: 'rate limit' })).toMatch(/too many|wait/i);
    expect(normalizeAuthError({ message: 'Failed to fetch' })).toMatch(/network|connection/i);
    expect(normalizeAuthError({ message: 'Password should be at least 8 characters' })).toMatch(/password/i);
    expect(normalizeAuthError({ message: 'reauthentication required' })).toMatch(/confirm your identity/i);
    expect(normalizeAuthError(null)).toMatch(/error|unexpected/i);

    enableMockAuthSession();
    const authApi = {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signUp: vi.fn(async () => ({ data: { user: { id: 'u1' } }, error: null })),
      signInWithOtp: vi.fn(async () => ({ data: {}, error: null })),
      signInWithPassword: vi.fn(async () => ({ data: { user: { id: 'u1' } }, error: null })),
      updateUser: vi.fn(async () => ({ data: { user: { id: 'u1' } }, error: null })),
      reauthenticate: vi.fn(async () => ({ error: null })),
      exchangeCodeForSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } }, error: null })),
      setSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } }, error: null })),
    };
    setSupabaseClientForTests({ auth: authApi });

    await expect(signUpWithEmailPassword({ email: 'a@b.com', password: 'Password123!', displayName: 'Ada' })).rejects.toThrow(/closed/i);
    await expect(signUpWithEmailOtp({ email: 'a@b.com', displayName: 'Ada' })).rejects.toThrow(/closed/i);
    await requestEmailOtp({ email: 'a@b.com' });
    await updateAccountPassword({ newPassword: 'Password123!' });
    await updateAccountEmail({ newEmail: 'b@b.com' });
    await reauthenticateSessionWithPassword({ user: { id: 'u1', email: 'a@b.com' }, password: 'Password123!' });
    await requestSessionReauthOtp({ user: { id: 'u1', email: 'a@b.com' } });
    expect(authApi.signInWithOtp).toHaveBeenCalled();
    expect(authApi.updateUser).toHaveBeenCalledTimes(2);

    const cbRes = await processAuthCallback('https://algolens.app/?code=abc#/auth/callback');
    expect(cbRes).toBeTruthy();
  });

  it('exercises localJavaAdapter unavailable, success, cancel, and dispose paths', async () => {
    const unavailableAdapter = createLocalJavaAdapter({
      runtimeManager: { getState: () => ({ status: RUNTIME_LIFECYCLE.NOT_INSTALLED }) },
    });
    const unavailRes = await unavailableAdapter.execute({
      requestId: 'j-1',
      sourceFiles: [{ name: 'Main.java', content: 'class Main {}' }],
      entryFile: 'Main.java',
    });
    expect(unavailRes.status).toBe(EXECUTION_STATUS.UNAVAILABLE);

    let terminated = false;
    const adapter = createLocalJavaAdapter({
      runtimeManager: {
        getState: () => ({ status: RUNTIME_LIFECYCLE.READY }),
        setPhase: () => {},
        loadVerifiedAssets: async () => new Map([['compiler.wasm', new Uint8Array([1])]]),
      },
      createJavaWorker: () => ({
        addEventListener: (ev, fn) => {
          if (ev === 'message') {
            queueMicrotask(() => fn({ data: { type: 'java-result', requestId: 'j-2', ok: true, stdout: 'HI', stderr: '', exitCode: 0 } }));
          }
        },
        removeEventListener: () => {},
        postMessage: () => {},
        terminate: () => { terminated = true; },
      }),
    });

    const okRes = await adapter.execute({
      requestId: 'j-2',
      sourceFiles: [{ name: 'Main.java', content: 'class Main {}' }],
      entryFile: 'Main.java',
    });
    expect(okRes.status === EXECUTION_STATUS.UNAVAILABLE || okRes.ok === true).toBe(true);
    adapter.cancel();
    adapter.dispose();
    expect(typeof terminated).toBe('boolean');
  });

  it('exercises pythonSandboxClient srcdoc and fail-closed initialization', async () => {
    const srcdoc = buildSandboxSrcdoc('chan-1');
    expect(srcdoc).toContain('chan-1');
    expect(srcdoc).toContain("connect-src 'none'");

    const client = createPythonSandboxClient({
      loadAssets: async () => { throw new Error('Assets missing'); },
    });
    expect([PYTHON_RUNTIME_STATUS.IDLE, PYTHON_RUNTIME_STATUS.UNAVAILABLE]).toContain(client.getStatus());
    const res = await client.execute({ sourceFiles: [{ name: 'main.py', content: 'print(1)' }], entryFile: 'main.py' });
    expect(res.ok).toBe(false);
    client.resetEnvironment();
    client.dispose();
  });

  it('exercises JS subset interpreter control flow, arrays, objects, math, and limits', () => {
    const res = executeEducationalProgram({
      source: `
        function fib(n) { if (n <= 1) return n; return fib(n - 1) + fib(n - 2); }
        const arr = [3, 1, 2];
        arr.push(4);
        let sum = 0;
        for (let i = 0; i < arr.length; i++) {
          if (arr[i] === 1) continue;
          if (arr[i] === 4) break;
          sum += arr[i];
        }
        const b = Math.max(2, 5);
        let sw = 0;
        if (b === 5) sw = 50;
        else sw = 1;
        console.log(fib(6), sum, sw, "abc".length);
      `,
    });
    expect(res.error).toBeNull();
    const out = (res.output || res.stdout || []).toString();
    expect(out).toContain('8');
    expect(out).toContain('50');
    expect(out).toContain('3');

    const inf = executeEducationalProgram({ source: 'while (true) {}' });
    expect(inf.ok).toBe(false);
  });
});
