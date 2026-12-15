import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { AuthCallbackPage } from '../pages/AuthCallbackPage.jsx';
import { AccountSecurityPage } from '../pages/AccountSecurityPage.jsx';
import { ProfilePage } from '../pages/ProfilePage.jsx';
import { SignupPage } from '../pages/SignupPage.jsx';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from '../pages/ResetPasswordPage.jsx';
import {
  enableMockAuthSession,
  cleanupMockAuthSession,
} from './helpers/mockAuthSession.js';

const mockUser = {
  id: 'user-1',
  email: 'learner@example.com',
  aud: 'authenticated',
  role: 'authenticated',
  user_metadata: { display_name: 'Algo Learner' },
};
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import {
  validateAvatarFile,
  clearProfileCaches,
  updateOwnProfile,
  uploadProfileAvatar,
  removeProfileAvatar,
} from '../services/profileService.js';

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

function makeSupabaseMock(user = mockUser) {
  const storageApi = {
    upload: vi.fn(async () => ({ error: null })),
    remove: vi.fn(async () => ({ error: null })),
    createSignedUrl: vi.fn(async () => ({ data: { signedUrl: 'https://cdn.example.invalid/avatar.png' }, error: null })),
  };
  const tableApi = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(async () => ({ data: { id: user.id, display_name: 'Algo Learner', avatar_path: null }, error: null })),
    upsert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    single: vi.fn(async () => ({ data: { id: user.id, display_name: 'Updated Learner', avatar_path: null }, error: null })),
  };
  return {
    auth: {
      getSession: async () => ({ data: { session: { user, access_token: 'tok' } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      updateUser: vi.fn(async () => ({ data: { user }, error: null })),
      signOut: vi.fn(async () => ({ error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ data: {}, error: null })),
      signUp: vi.fn(async () => ({ data: { user }, error: null })),
      signInWithPassword: vi.fn(async () => ({ data: { user }, error: null })),
      reauthenticate: vi.fn(async () => ({ error: null })),
    },
    from: vi.fn(() => tableApi),
    storage: { from: vi.fn(() => storageApi) },
    functions: { invoke: vi.fn(async () => ({ data: { ok: true }, error: null })) },
  };
}

describe('P08.24 Auth, Security & Profile Pages Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    clearProfileCaches();
  });

  afterEach(() => {
    cleanupMockAuthSession();
    vi.restoreAllMocks();
  });

  it('validates avatar files and exercises profileService CRUD with mocked Supabase', async () => {
    expect(validateAvatarFile(null).valid).toBe(false);
    expect(validateAvatarFile({ type: 'image/svg+xml', size: 100 }).valid).toBe(false);
    expect(validateAvatarFile({ type: 'image/png', size: 0 }).valid).toBe(false);
    expect(validateAvatarFile({ type: 'image/png', size: 3 * 1024 * 1024 }).valid).toBe(false);
    expect(validateAvatarFile({ type: 'image/png', size: 1024 }).valid).toBe(true);

    enableMockAuthSession();
    const user = mockUser;
    setSupabaseClientForTests(makeSupabaseMock(user));

    const updated = await updateOwnProfile(user.id, { displayName: 'Updated Learner' });
    expect(updated.display_name).toBe('Updated Learner');

    const file = new File([new Uint8Array([137, 80, 78, 71])], 'avatar.png', { type: 'image/png' });
    const uploaded = await uploadProfileAvatar(user.id, file);
    expect(uploaded.signedUrl).toContain('avatar.png');

    await removeProfileAvatar(user.id, `${user.id}/avatar.png`);
  });

  it('renders AuthCallbackPage and redirects authenticated users to home', async () => {
    enableMockAuthSession();
    setSupabaseClientForTests(makeSupabaseMock());

    renderWithProviders(
      <Routes>
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/" element={<div>Dashboard Home</div>} />
      </Routes>,
      ['/auth/callback']
    );

    await waitFor(() => {
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
    });
  });

  it('renders AccountSecurityPage unauthenticated guard and authenticated controls', async () => {
    enableMockAuthSession();
    renderWithProviders(
      <Routes>
        <Route path="/account/security" element={<AccountSecurityPage />} />
      </Routes>,
      ['/account/security']
    );
    await waitFor(() => {
      expect(screen.getByText(/Sign in to manage passwords/i)).toBeInTheDocument();
    });

    cleanup();
    cleanup();
    cleanupMockAuthSession();
    enableMockAuthSession();
    const client = makeSupabaseMock();
    setSupabaseClientForTests(client);

    renderWithProviders(
      <Routes>
        <Route path="/account/security" element={<AccountSecurityPage />} />
      </Routes>,
      ['/account/security']
    );

    await waitFor(() => {
      expect(screen.getByText(/Password Management/i)).toBeInTheDocument();
    });

    const newPwd = document.getElementById('security-new-password');
    const confirmPwd = document.getElementById('security-confirm-password');
    fireEvent.change(newPwd, { target: { value: 'short' } });
    fireEvent.change(confirmPwd, { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: /Update Password/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    fireEvent.change(newPwd, { target: { value: 'StrongPass#2026!' } });
    fireEvent.change(confirmPwd, { target: { value: 'StrongPass#2026!' } });
    fireEvent.click(screen.getByRole('button', { name: /Update Password/i }));
    await waitFor(() => {
      expect(client.auth.updateUser).toHaveBeenCalled();
    });
  });

  it('renders ProfilePage guest and authenticated display-name update flows', async () => {
    enableMockAuthSession();
    renderWithProviders(
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>,
      ['/profile']
    );
    await waitFor(() => {
      expect(screen.getByText(/Guest Workspace/i)).toBeInTheDocument();
    });

    cleanup();
    cleanupMockAuthSession();
    enableMockAuthSession();
    setSupabaseClientForTests(makeSupabaseMock());

    renderWithProviders(
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>,
      ['/profile']
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Preferred display name/i)).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/Preferred display name/i);
    fireEvent.change(input, { target: { value: 'Updated Learner' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Display name updated/i)).toBeInTheDocument();
    });
  });

  it('renders SignupPage, ForgotPasswordPage, and ResetPasswordPage', async () => {
    enableMockAuthSession();
    setSupabaseClientForTests(makeSupabaseMock());

    renderWithProviders(
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Routes>,
      ['/signup']
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });

    renderWithProviders(
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Routes>,
      ['/forgot-password']
    );
    await waitFor(() => {
      expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'learner@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    renderWithProviders(
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Routes>,
      ['/reset-password']
    );
    await waitFor(() => {
      expect(screen.getByText(/Choose a new password/i)).toBeInTheDocument();
    });
  });
});
