import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { VerifyPage } from '../pages/VerifyPage.jsx';
import CustomVisualizerPage from '../pages/labs/CustomVisualizerPage.jsx';
import CrossLanguageBenchmarkPage from '../pages/labs/CrossLanguageBenchmarkPage.jsx';
import {
  enableMockAuthSession,
  cleanupMockAuthSession,
} from './helpers/mockAuthSession.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import {
  signInWithEmailPassword,
  requestPasswordResetEmail,
  resendVerificationCode,
  verifyOtpCode,
  signOutUser,
  normalizeAuthError,
} from '../auth/authService.js';

function renderWithProviders(ui, initialEntries = ['/verify']) {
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

describe('P08.23 Pages & Auth Service Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanupMockAuthSession();
    vi.restoreAllMocks();
  });

  it('renders VerifyPage fallback when no contact is in location state', async () => {
    enableMockAuthSession();
    renderWithProviders(
      <Routes>
        <Route path="/verify" element={<VerifyPage />} />
      </Routes>,
      ['/verify']
    );
    await waitFor(() => {
      expect(screen.getByText(/No pending verification request was found/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Go to Sign in/i })).toBeInTheDocument();
  });

  it('renders VerifyPage OTP form when contact is present and handles resend', async () => {
    enableMockAuthSession();
    const resendSpy = vi.fn(async () => ({ data: {}, error: null }));
    setSupabaseClientForTests({
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        resend: resendSpy,
        signInWithOtp: resendSpy,
      },
    });

    renderWithProviders(
      <Routes>
        <Route path="/verify" element={<VerifyPage />} />
      </Routes>,
      [{ pathname: '/verify', state: { contact: 'learner@example.com', type: 'signup' } }]
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Resend/i })).toBeInTheDocument();
    });
    const resendBtn = screen.getByRole('button', { name: /Resend/i });
    fireEvent.click(resendBtn);
    await waitFor(() => {
      expect(resendBtn).toBeInTheDocument();
    });
  });

  it('renders CustomVisualizerPage and runs a JS trace', async () => {
    render(
      <MemoryRouter>
        <CustomVisualizerPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Custom Source-to-Visualization Lab/i)).toBeInTheDocument();
    const runBtn = screen.getByRole('button', { name: /Trace & Visualize/i });
    fireEvent.click(runBtn);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Trace & Visualize/i })).not.toBeDisabled();
    });
  });

  it('renders CrossLanguageBenchmarkPage and displays Run Benchmark control', () => {
    render(
      <MemoryRouter>
        <CrossLanguageBenchmarkPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Cross-Language Benchmark Laboratory/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Run Benchmark/i })).toBeInTheDocument();
  });

  it('covers authService validation, error normalization, and signOut', async () => {
    const { mockClient } = enableMockAuthSession();
    mockClient.auth.resend = async () => ({ data: {}, error: null });
    const signInRes = await signInWithEmailPassword({ email: 'learner@example.com', password: 'password123' });
    expect(signInRes).toHaveProperty('user');
    await expect(requestPasswordResetEmail({ email: 'not-an-email' })).rejects.toThrow();
    await expect(verifyOtpCode({ contact: 'learner@example.com', token: '123456', type: 'signup' })).resolves.toEqual({ user: null, session: null });
    await expect(resendVerificationCode({ contact: 'learner@example.com', type: 'signup' })).resolves.toBeDefined();
    await expect(signOutUser()).resolves.toEqual({ error: null });
    expect(normalizeAuthError({ message: 'Invalid login credentials' })).toMatch(/Incorrect.*password/i);
    expect(normalizeAuthError({ message: 'Email rate limit exceeded' })).toMatch(/rate|wait|many/i);
  });
});
