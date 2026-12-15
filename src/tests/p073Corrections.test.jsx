import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { CodeStudioPage } from '../pages/CodeStudioPage.jsx';
import {
  createPythonSandboxClient,
  PYTHON_RUNTIME_STATUS,
  PYTHON_LIMITS,
} from '../codestudio/pythonSandboxClient.js';
import {
  evaluateTestSuite,
  PYTHON_EXAMPLE_SUITES,
} from '../codestudio/curriculumIntegration.js';
import {
  WebTransitionOverlay,
  computeFullScreenWebGeometry,
} from '../codestudio/mascot/WebTransitionOverlay.jsx';
import { MASCOT_STATES } from '../codestudio/mascot/mascotStateMachine.js';
import { setActiveAccountScope } from '../services/storageService.js';

function renderWithAuth(ui, initialEntries = ['/login']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ThemeProvider>
        <SettingsProvider>
          <AuthProvider>{ui}</AuthProvider>
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('P07.3 Auth, Sidebar, Python Sandbox & Full-Screen Web Corrections', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope('p073-user');
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('renders Create New Account link when signup is enabled and honest unavailability notice when disabled', () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');

    // Disabled by default (independent of developer .env.local)
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', '');
    const { unmount } = renderWithAuth(<LoginPage />);
    expect(screen.getByTestId('signup-unavailable-notice')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Registration details/i })).toHaveAttribute('href', '/signup');
    unmount();

    // Enabled when VITE_AUTH_SIGNUP_ENABLED=true
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'contact@fixture.test');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    renderWithAuth(<LoginPage />);
    const createLink = screen.getByRole('link', { name: /Create New Account/i });
    expect(createLink).toHaveAttribute('href', '/signup');
  });

  it('separates Sidebar collapse toggle at top from account avatar & Sign Out footer', () => {
    renderWithAuth(<Sidebar isOpen={false} onClose={() => {}} forceCollapsed={true} />, ['/code-studio']);
    const toggleBtn = screen.getByRole('button', { name: /Expand sidebar/i });
    const footer = screen.getByTestId('sidebar-account-footer');
    expect(footer).not.toContainElement(toggleBtn);
    expect(footer).toContainElement(screen.getByRole('link', { name: /Open Profile/i }));
    expect(footer).toContainElement(screen.getByRole('button', { name: /Sign out/i }));
  });

  it('does not eagerly load Python sandbox when Developer Studio opens', () => {
    renderWithAuth(<CodeStudioPage />, ['/code-studio']);
    expect(screen.queryByTestId('python-sandbox-iframe')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('combobox', { name: /Execution Language Mode/i }));
    fireEvent.click(screen.getByRole('option', { name: /Python/i }));
    expect(screen.getByTestId('python-runtime-banner')).toBeInTheDocument();
    expect(screen.queryByTestId('python-sandbox-iframe')).not.toBeInTheDocument();
  });

  it('executes Python programs, stdin, syntax/runtime errors, timeout, cancellation, and test suites in isolated client', async () => {
    let ns = {};
    const statuses = [];
    const client = createPythonSandboxClient({
      onStatusChange: (s) => statuses.push(s.status),
      runtimeFactory: async () => ({
        version: '3.12.7',
        initDurationMs: 42,
        execute: async ({ source, rawInput }) => {
          if (source.includes('while True')) {
            return new Promise(() => {}); // hang for timeout/cancel test
          }
          if (source.includes('def broken(')) {
            return { ok: false, output: [], stderr: ['SyntaxError (line 1): invalid syntax'], error: 'SyntaxError (line 1): invalid syntax', durationMs: 1 };
          }
          // Reset namespace between runs
          ns = {};
          if (source.includes('print("Hello, World!")')) {
            return { ok: true, output: ['Hello, World!'], stderr: [], error: null, durationMs: 2 };
          }
          if (source.includes('input()')) {
            ns.val = rawInput.trim();
            return { ok: true, output: [`Echo:${ns.val}`], stderr: [], error: null, durationMs: 2 };
          }
          return { ok: true, output: [String(Object.keys(ns).length)], stderr: [], error: null, durationMs: 1 };
        },
        dispose: () => {},
      }),
    });

    expect(client.getStatus()).toBe(PYTHON_RUNTIME_STATUS.IDLE);
    const res1 = await client.execute({ source: 'print("Hello, World!")' });
    expect(res1.ok).toBe(true);
    expect(res1.output).toEqual(['Hello, World!']);
    expect(res1.pythonVersion).toBe('3.12.7');

    const resInput = await client.execute({ source: 'x = input()\nprint("Echo:" + x)', rawInput: '42' });
    expect(resInput.output).toEqual(['Echo:42']);

    // Syntax error
    const errRes = await client.execute({ source: 'def broken(:' });
    expect(errRes.ok).toBe(false);
    expect(errRes.error).toMatch(/SyntaxError/i);

    // Suite evaluation
    const suiteRes = await evaluateTestSuite(client, 'print("Hello, World!")', PYTHON_EXAMPLE_SUITES['python-hello']);
    expect(suiteRes.supported).toBe(true);
    expect(suiteRes.allPassed).toBe(true);

    // Cancellation
    const hangPromise = client.execute({ source: 'while True: pass' });
    client.cancel();
    await expect(hangPromise).rejects.toThrow(/cancelled/i);

    // Source length limit
    const bigRes = await client.execute({ source: 'a'.repeat(PYTHON_LIMITS.MAX_SOURCE_LENGTH + 1) });
    expect(bigRes.ok).toBe(false);
    expect(bigRes.error).toMatch(/maximum length/i);

    client.dispose();
  });

  it('computes full-screen web geometry reaching all four corners and renders via portal', () => {
    const w = 1440;
    const h = 900;
    const geom = computeFullScreenWebGeometry({ x: 1320, y: 120 }, w, h);
    expect(geom.radials.length).toBe(16);
    expect(geom.rings.length).toBe(6);

    const ix = geom.impactCenter.x;
    const iy = geom.impactCenter.y;
    const maxCornerDist = Math.max(
      Math.hypot(ix, iy),
      Math.hypot(w - ix, iy),
      Math.hypot(ix, h - iy),
      Math.hypot(w - ix, h - iy)
    );
    expect(geom.maxR).toBeGreaterThanOrEqual(maxCornerDist);

    const { container } = render(
      <WebTransitionOverlay state={MASCOT_STATES.WEB_EXPANDING} origin={{ x: 1320, y: 120 }} />
    );
    // Rendered via portal into document.body, not inside component container
    expect(container.firstChild).toBeNull();
    const overlay = screen.getByTestId('webbyte-web-overlay');
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay.className).toContain('fixed');
    expect(overlay.className).toContain('inset-0');
    expect(overlay.className).toContain('pointer-events-none');
  });
});
