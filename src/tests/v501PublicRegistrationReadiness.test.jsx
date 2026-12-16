import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { ProtectedRoute } from '../components/auth/ProtectedRoute.jsx';
import { SignupPage } from '../pages/SignupPage.jsx';
import { AccountSettingsPage } from '../pages/AccountSettingsPage.jsx';
import { AccountSecurityPage } from '../pages/AccountSecurityPage.jsx';
import { TermsPage } from '../pages/TermsPage.jsx';
import { PrivacyPage } from '../pages/PrivacyPage.jsx';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import { TURNSTILE_TEST_SITE_KEYS } from '../auth/captchaConfig.js';
import { resetTurnstileLoaderForTests, setTurnstileApiForTests } from '../auth/turnstileLoader.js';
import {
  POLICY_ACCEPTANCE_SOURCES,
  POLICY_TYPES,
  POLICY_VERSIONS,
  REGISTRATION_ELIGIBILITY_ATTESTATION_LABEL,
  REGISTRATION_ELIGIBILITY_STATEMENT,
  buildRegistrationAttestationMetadata,
  validatePolicyAcknowledgment,
  validateRegistrationRequirements,
} from '../auth/policyConfig.js';
import {
  fetchPolicyAcceptanceStatus,
  recordPolicyAcceptances,
  signUpWithEmailOtp,
  signUpWithEmailPassword,
} from '../auth/authService.js';
import { buildAccountExportPayload, getSyncConsentState } from '../services/cloudSyncService.js';
import {
  getStoredProgress,
  saveStoredProgress,
} from '../services/storageService.js';
import { DEFAULT_ALLOWED_ORIGINS } from '../../supabase/functions/delete-account/security.ts';
import { TABLE_OWNERSHIP_COLUMNS } from '../../scripts/rlsVerifierHelpers.mjs';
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
      const id = `ts-pub-${seq++}`;
      instances.set(id, { el, opts });
      return id;
    }),
    reset: vi.fn(),
    remove: vi.fn((id) => instances.delete(id)),
    emitToken(token = 'pub-turnstile-tok') {
      const list = Array.from(instances.values());
      list[list.length - 1]?.opts?.callback?.(token);
    },
  };
}

describe('v5.0.1 Final Public Registration — Eligibility, Backend Enforcement & Policy Acceptance', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    cleanupMockAuthSession();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    vi.stubEnv('VITE_AUTH_EMAIL_ENABLED', 'true');
    vi.stubEnv('VITE_PRIVACY_CONTACT', 'algolens.5.0@gmail.com');
    vi.stubEnv('VITE_AUTH_SIGNUP_ENABLED', 'true');
    vi.stubEnv('VITE_AUTH_CAPTCHA_ENABLED', 'true');
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', TURNSTILE_TEST_SITE_KEYS.ALWAYS_PASSES);
  });

  afterEach(() => {
    cleanup();
    cleanupMockAuthSession();
    resetTurnstileLoaderForTests();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('validates registration & policy acknowledgments fail-closed across missing, null, wrong-type, and false inputs', () => {
    expect(validateRegistrationRequirements().valid).toBe(false);
    expect(validateRegistrationRequirements(null).valid).toBe(false);
    expect(validateRegistrationRequirements({}).valid).toBe(false);

    const invalidCases = [
      // Missing each field individually
      { termsAccepted: true, privacyAcknowledged: true },
      { eligibilityConfirmed: true, privacyAcknowledged: true },
      { eligibilityConfirmed: true, termsAccepted: true },
      // JSON null values
      { eligibilityConfirmed: null, termsAccepted: true, privacyAcknowledged: true },
      { eligibilityConfirmed: true, termsAccepted: null, privacyAcknowledged: true },
      { eligibilityConfirmed: true, termsAccepted: true, privacyAcknowledged: null },
      // Incorrect types (string/number/object)
      { eligibilityConfirmed: 'true', termsAccepted: true, privacyAcknowledged: true },
      { eligibilityConfirmed: true, termsAccepted: 1, privacyAcknowledged: true },
      { eligibilityConfirmed: true, termsAccepted: true, privacyAcknowledged: {} },
      // False confirmations
      { eligibilityConfirmed: false, termsAccepted: true, privacyAcknowledged: true },
      { eligibilityConfirmed: true, termsAccepted: false, privacyAcknowledged: true },
      { eligibilityConfirmed: true, termsAccepted: true, privacyAcknowledged: false },
    ];

    for (const candidate of invalidCases) {
      expect(validateRegistrationRequirements(candidate).valid).toBe(false);
      expect(
        validatePolicyAcknowledgment({ eligibilityRequired: true, ...candidate }).valid
      ).toBe(false);
    }

    // Pre-launch existing accounts (eligibilityRequired: false) do not require adult attestation
    expect(
      validatePolicyAcknowledgment({
        eligibilityRequired: false,
        eligibilityConfirmed: false,
        termsAccepted: true,
        privacyAcknowledged: true,
      }).valid
    ).toBe(true);

    expect(
      buildRegistrationAttestationMetadata({
        eligibilityConfirmed: true,
        termsAccepted: true,
        privacyAcknowledged: true,
      })
    ).toEqual({
      eligibility_confirmed: true,
      eligibility_version: POLICY_VERSIONS[POLICY_TYPES.ELIGIBILITY_18_PLUS],
      terms_accepted: true,
      terms_version: POLICY_VERSIONS[POLICY_TYPES.TERMS],
      privacy_acknowledged: true,
      privacy_version: POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
    });
  });

  it('keeps all 4 SignupPage checkboxes unpreselected and enforces 18+ eligibility, Terms, Privacy, and optional sync', async () => {
    const turnstileApi = createTurnstileHarness();
    setTurnstileApiForTests(turnstileApi);
    const signUp = vi.fn(async () => ({
      data: { user: { id: 'u-18plus', email: 'adult@example.com' }, session: null },
      error: null,
    }));
    const signInWithOtp = vi.fn(async () => ({ data: {}, error: null }));
    setSupabaseClientForTests({
      auth: {
        getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
        onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
        signUp,
        signInWithOtp,
      },
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn(async () => ({ data: null, error: null })),
      })),
    });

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

    expect(screen.getByText(REGISTRATION_ELIGIBILITY_STATEMENT)).toBeInTheDocument();

    const eligibilityBox = screen.getByLabelText(/I confirm that I am 18 years of age or older/i);
    const termsBox = screen.getByLabelText(/I have read and accept the/i);
    const privacyBox = screen.getByLabelText(/I acknowledge the/i);
    const syncBox = screen.getByLabelText(/Enable cross-device cloud synchronization/i);

    expect(eligibilityBox).not.toBeChecked();
    expect(termsBox).not.toBeChecked();
    expect(privacyBox).not.toBeChecked();
    expect(syncBox).not.toBeChecked();

    await user.type(screen.getByLabelText(/Email address/i), 'adult@example.com');
    await user.type(screen.getByLabelText('Create password'), 'correct horse battery');
    await user.type(screen.getByLabelText('Confirm password'), 'correct horse battery');
    act(() => turnstileApi.emitToken('tok-1'));

    // Missing eligibility blocks submission
    await user.click(screen.getByRole('button', { name: /Create account & verify/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/18 years of age or older/i);
    expect(signUp).not.toHaveBeenCalled();

    // Missing Terms blocks submission
    await user.click(eligibilityBox);
    await user.click(screen.getByRole('button', { name: /Create account & verify/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Terms of Use/i);
    expect(signUp).not.toHaveBeenCalled();

    // Missing Privacy blocks submission
    await user.click(termsBox);
    await user.click(screen.getByRole('button', { name: /Create account & verify/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Privacy Notice/i);
    expect(signUp).not.toHaveBeenCalled();

    // Completing Privacy while leaving optional cloud sync unchecked submits attestation metadata
    await user.click(privacyBox);
    expect(syncBox).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: /Create account & verify/i }));

    await waitFor(() => expect(signUp).toHaveBeenCalledTimes(1));
    expect(signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'adult@example.com',
        options: expect.objectContaining({
          captchaToken: 'tok-1',
          data: expect.objectContaining({
            eligibility_confirmed: true,
            eligibility_version: POLICY_VERSIONS[POLICY_TYPES.ELIGIBILITY_18_PLUS],
            terms_accepted: true,
            terms_version: POLICY_VERSIONS[POLICY_TYPES.TERMS],
            privacy_acknowledged: true,
            privacy_version: POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
          }),
        }),
      })
    );
    expect(getSyncConsentState('u-18plus')).toBe('disabled');
  });

  it('rejects missing confirmations in authService signup methods before calling Supabase', async () => {
    const signUp = vi.fn();
    const signInWithOtp = vi.fn();
    setSupabaseClientForTests({ auth: { signUp, signInWithOtp } });

    await expect(
      signUpWithEmailPassword({
        email: 'adult@example.com',
        password: 'correct horse battery',
        captchaToken: 'tok',
        eligibilityConfirmed: false,
        termsAccepted: true,
        privacyAcknowledged: true,
      })
    ).rejects.toThrow(/18 years of age or older/i);

    await expect(
      signUpWithEmailOtp({
        email: 'adult@example.com',
        captchaToken: 'tok',
        eligibilityConfirmed: true,
        termsAccepted: false,
        privacyAcknowledged: true,
      })
    ).rejects.toThrow(/Terms of Use/i);

    await expect(
      signUpWithEmailOtp({
        email: 'adult@example.com',
        captchaToken: 'tok',
        eligibilityConfirmed: true,
        termsAccepted: true,
        privacyAcknowledged: false,
      })
    ).rejects.toThrow(/Privacy Notice/i);

    expect(signUp).not.toHaveBeenCalled();
    expect(signInWithOtp).not.toHaveBeenCalled();
  });

  it('records policy acceptances via authenticated RPC without client-selected source or timestamp and rejects outdated versions', async () => {
    const rpc = vi.fn(async (fnName, params) => {
      if (fnName === 'algolens_get_policy_acceptance_status') {
        return {
          data: {
            satisfied: false,
            eligibilityRequired: true,
            existingAccountEligibilityPending: false,
            currentVersions: POLICY_VERSIONS,
            acceptances: [],
          },
          error: null,
        };
      }
      if (fnName === 'algolens_record_policy_acceptances') {
        if (
          params.p_terms_version !== POLICY_VERSIONS[POLICY_TYPES.TERMS] ||
          params.p_privacy_version !== POLICY_VERSIONS[POLICY_TYPES.PRIVACY] ||
          params.p_eligibility_version !== POLICY_VERSIONS[POLICY_TYPES.ELIGIBILITY_18_PLUS]
        ) {
          return { data: null, error: { message: 'Unsupported or outdated policy version.' } };
        }
        return {
          data: {
            satisfied: true,
            eligibilityRequired: true,
            existingAccountEligibilityPending: false,
            currentVersions: POLICY_VERSIONS,
            acceptances: [
              {
                policyType: POLICY_TYPES.ELIGIBILITY_18_PLUS,
                policyVersion: params.p_eligibility_version,
                acceptedAt: '2026-12-16T15:00:00Z',
                source: POLICY_ACCEPTANCE_SOURCES.POLICY_UPDATE,
              },
              {
                policyType: POLICY_TYPES.TERMS,
                policyVersion: params.p_terms_version,
                acceptedAt: '2026-12-16T15:00:00Z',
                source: POLICY_ACCEPTANCE_SOURCES.POLICY_UPDATE,
              },
              {
                policyType: POLICY_TYPES.PRIVACY,
                policyVersion: params.p_privacy_version,
                acceptedAt: '2026-12-16T15:00:00Z',
                source: POLICY_ACCEPTANCE_SOURCES.POLICY_UPDATE,
              },
            ],
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });

    const client = { rpc };
    setSupabaseClientForTests(client);

    const status = await fetchPolicyAcceptanceStatus(client);
    expect(status.satisfied).toBe(false);
    expect(status.eligibilityRequired).toBe(true);
    expect(status.acceptances).toEqual([]);

    await expect(
      recordPolicyAcceptances({
        eligibilityRequired: true,
        eligibilityConfirmed: true,
        termsAccepted: true,
        privacyAcknowledged: true,
        termsVersion: 'v0.0.0-outdated',
      })
    ).rejects.toThrow(/outdated or unsupported/i);

    await expect(
      recordPolicyAcceptances({
        eligibilityRequired: true,
        eligibilityConfirmed: true,
        termsAccepted: true,
        privacyAcknowledged: true,
        privacyVersion: 'v0.0.0-outdated',
      })
    ).rejects.toThrow(/outdated or unsupported/i);

    await expect(
      recordPolicyAcceptances({
        eligibilityRequired: true,
        eligibilityConfirmed: true,
        termsAccepted: true,
        privacyAcknowledged: true,
        eligibilityVersion: 'v0.0.0-outdated',
      })
    ).rejects.toThrow(/outdated or unsupported/i);

    const recorded = await recordPolicyAcceptances({
      eligibilityRequired: true,
      eligibilityConfirmed: true,
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    expect(recorded.satisfied).toBe(true);
    expect(recorded.acceptances).toHaveLength(3);
    // Ensure RPC call does NOT pass client-forged source, timestamp, or user_id
    const rpcParams = rpc.mock.calls[4][1];
    expect(rpcParams).not.toHaveProperty('source');
    expect(rpcParams).not.toHaveProperty('p_source');
    expect(rpcParams).not.toHaveProperty('accepted_at');
    expect(rpcParams).not.toHaveProperty('p_accepted_at');
    expect(rpcParams).not.toHaveProperty('user_id');
  });

  it('preserves existing accounts without forcing 18+ attestation, protects local learning progress, and keeps export & deletion accessible', async () => {
    const { session } = enableMockAuthSession({ userId: 'u-existing-1', email: 'existing@example.com' });
    saveStoredProgress(
      {
        version: 1,
        lastUpdated: '2026-12-15T10:00:00Z',
        topics: {
          'bubble-sort': {
            status: 'completed',
            firstStudiedAt: '2026-12-14T10:00:00Z',
            updatedAt: '2026-12-15T10:00:00Z',
            completedAt: '2026-12-15T10:00:00Z',
          },
        },
      },
      'u-existing-1'
    );

    const upsertSpy = vi.fn(async () => ({ error: null }));
    let accepted = false;

    const rpcSpy = vi.fn(async (fnName, params) => {
      if (fnName === 'algolens_get_policy_acceptance_status') {
        return {
          data: {
            satisfied: accepted,
            eligibilityRequired: false,
            existingAccountEligibilityPending: true,
            currentVersions: POLICY_VERSIONS,
            acceptances: accepted
              ? [
                  {
                    policyType: POLICY_TYPES.TERMS,
                    policyVersion: POLICY_VERSIONS[POLICY_TYPES.TERMS],
                    acceptedAt: '2026-12-16T15:30:00Z',
                    source: POLICY_ACCEPTANCE_SOURCES.EXISTING_ACCOUNT_ACKNOWLEDGMENT,
                  },
                  {
                    policyType: POLICY_TYPES.PRIVACY,
                    policyVersion: POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
                    acceptedAt: '2026-12-16T15:30:00Z',
                    source: POLICY_ACCEPTANCE_SOURCES.EXISTING_ACCOUNT_ACKNOWLEDGMENT,
                  },
                ]
              : [],
          },
          error: null,
        };
      }
      if (fnName === 'algolens_record_policy_acceptances') {
        accepted = true;
        return {
          data: {
            satisfied: true,
            eligibilityRequired: false,
            existingAccountEligibilityPending: true,
            currentVersions: POLICY_VERSIONS,
            acceptances: [
              {
                policyType: POLICY_TYPES.TERMS,
                policyVersion: params.p_terms_version,
                acceptedAt: '2026-12-16T15:30:00Z',
                source: POLICY_ACCEPTANCE_SOURCES.EXISTING_ACCOUNT_ACKNOWLEDGMENT,
              },
              {
                policyType: POLICY_TYPES.PRIVACY,
                policyVersion: params.p_privacy_version,
                acceptedAt: '2026-12-16T15:30:00Z',
                source: POLICY_ACCEPTANCE_SOURCES.EXISTING_ACCOUNT_ACKNOWLEDGMENT,
              },
            ],
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });

    setSupabaseClientForTests({
      auth: {
        getSession: vi.fn(async () => ({ data: { session }, error: null })),
        onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
        signOut: vi.fn(async () => ({ error: null })),
      },
      rpc: rpcSpy,
      from: vi.fn(() => ({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn(async () => ({ data: [], error: null })),
        maybeSingle: vi.fn(async () => ({ data: { id: 'u-existing-1', display_name: 'Existing' }, error: null })),
        upsert: upsertSpy,
      })),
      storage: {
        from: vi.fn(() => ({
          createSignedUrl: vi.fn(async () => ({ data: null, error: null })),
        })),
      },
    });

    // 1. Protected dashboard renders PolicyAcceptanceGate WITHOUT forcing 18+ attestation
    const dashView = renderWithProviders(
      <Routes>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div data-testid="protected-dashboard-ok">Protected Dashboard</div>
            </ProtectedRoute>
          }
        />
        <Route path="/account/settings" element={<AccountSettingsPage />} />
        <Route path="/account/security" element={<AccountSecurityPage />} />
      </Routes>,
      ['/dashboard']
    );

    expect(await screen.findByTestId('policy-acceptance-gate')).toBeInTheDocument();
    expect(screen.queryByTestId('protected-dashboard-ok')).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(new RegExp(REGISTRATION_ELIGIBILITY_ATTESTATION_LABEL, 'i'))
    ).not.toBeInTheDocument();
    expect(upsertSpy).not.toHaveBeenCalled();
    expect(getStoredProgress('u-existing-1').topics['bubble-sort']?.status).toBe('completed');
    expect(screen.getByRole('link', { name: /Export data \(JSON\)/i })).toHaveAttribute('href', '/account/settings');
    expect(screen.getByRole('link', { name: /Delete account/i })).toHaveAttribute('href', '/account/security');

    // 2. AccountSettingsPage and AccountSecurityPage remain accessible for export & deletion
    dashView.unmount();
    const settingsView = renderWithProviders(
      <Routes>
        <Route
          path="/account/settings"
          element={
            <ProtectedRoute>
              <AccountSettingsPage />
            </ProtectedRoute>
          }
        />
      </Routes>,
      ['/account/settings']
    );
    expect(await screen.findByRole('heading', { name: /Account Settings/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Export my data \(JSON\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sync now/i })).toBeDisabled();
    settingsView.unmount();

    const secView = renderWithProviders(
      <Routes>
        <Route
          path="/account/security"
          element={
            <ProtectedRoute>
              <AccountSecurityPage />
            </ProtectedRoute>
          }
        />
      </Routes>,
      ['/account/security']
    );
    expect(await screen.findByRole('heading', { name: /Security & Sessions/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Permanently delete my account/i })).toBeInTheDocument();
    secView.unmount();

    // 3. Accepting Terms & Privacy unlocks protected dashboard without fabricating eligibility_18_plus
    // and preserves existing local learning progress across subsequent sync
    renderWithProviders(
      <Routes>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div data-testid="protected-dashboard-ok">Protected Dashboard</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      ['/dashboard']
    );

    expect(await screen.findByTestId('policy-acceptance-gate')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/I have read and accept the/i));
    fireEvent.click(screen.getByLabelText(/I acknowledge the/i));
    fireEvent.click(screen.getByRole('button', { name: /Confirm & continue/i }));

    expect(await screen.findByTestId('protected-dashboard-ok')).toBeInTheDocument();
    expect(rpcSpy).toHaveBeenCalledWith('algolens_record_policy_acceptances', {
      p_terms_accepted: true,
      p_terms_version: POLICY_VERSIONS[POLICY_TYPES.TERMS],
      p_privacy_acknowledged: true,
      p_privacy_version: POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
      p_eligibility_confirmed: null,
      p_eligibility_version: null,
    });
    expect(getStoredProgress('u-existing-1').topics['bubble-sort']?.status).toBe('completed');
  });

  it('includes sanitized policy acceptance metadata in JSON export and preserves migration SQL NULL-safety & security contracts', () => {
    const exported = buildAccountExportPayload({
      user: { id: 'u-exp-1', email: 'learner@example.com' },
      profile: { display_name: 'Learner' },
      policyAcceptances: [
        {
          policyType: POLICY_TYPES.TERMS,
          policyVersion: POLICY_VERSIONS[POLICY_TYPES.TERMS],
          acceptedAt: '2026-12-16T15:00:00Z',
          source: POLICY_ACCEPTANCE_SOURCES.SIGNUP,
        },
      ],
    });
    expect(exported.policyAcceptances).toEqual([
      {
        policyType: POLICY_TYPES.TERMS,
        policyVersion: POLICY_VERSIONS[POLICY_TYPES.TERMS],
        acceptedAt: '2026-12-16T15:00:00Z',
        source: POLICY_ACCEPTANCE_SOURCES.SIGNUP,
      },
    ]);
    expect(JSON.stringify(exported)).not.toContain('learner@example.com');

    // Account deletion CORS & RLS table ownership include Cloudflare Pages and user_policy_acceptances
    expect(DEFAULT_ALLOWED_ORIGINS).toContain('https://algolens-ezc.pages.dev');
    expect(TABLE_OWNERSHIP_COLUMNS.user_policy_acceptances).toBe('user_id');

    // Static SQL contract verification (not a substitute for live PostgreSQL execution)
    const migrationSql = fs.readFileSync(
      'supabase/migrations/20261216000001_algolens_policy_acceptances_and_registration_gate.sql',
      'utf8'
    );
    expect(migrationSql).toContain('create table if not exists public.policy_versions');
    expect(migrationSql).toContain('create table if not exists public.user_policy_acceptances');
    expect(migrationSql).toContain('references auth.users(id) on delete cascade');
    expect(migrationSql).toContain('constraint uq_user_policy_acceptances unique (user_id, policy_type, policy_version)');
    expect(migrationSql).toContain('alter table public.user_policy_acceptances force row level security');
    expect(migrationSql).toContain('revoke all on table public.user_policy_acceptances from public, anon, authenticated, service_role');
    expect(migrationSql).toContain('grant select on table public.user_policy_acceptances to authenticated');
    expect(migrationSql).toContain("jsonb_typeof(p_meta -> 'eligibility_confirmed') is distinct from 'boolean'");
    expect(migrationSql).toContain("if public.algolens_validate_registration_metadata(v_meta) is distinct from true then");
    expect(migrationSql).toContain('u.email_confirmed_at is not null');
    expect(migrationSql).toContain('as restrictive for insert to authenticated');
    expect(migrationSql).toContain('as restrictive for update to authenticated');
    expect(migrationSql).not.toMatch(/algolens_record_policy_acceptances\([^)]*p_source/i);
    expect(migrationSql).toContain(`'${POLICY_VERSIONS[POLICY_TYPES.TERMS]}'`);
    expect(migrationSql).toContain(`'${POLICY_VERSIONS[POLICY_TYPES.ELIGIBILITY_18_PLUS]}'`);
  });

  it('accurately discloses 18+ self-attestation and policy acceptance records on PrivacyPage and TermsPage', () => {
    const termsView = renderWithProviders(<TermsPage />, ['/terms']);
    expect(termsView.container.textContent).toMatch(/aged 18 years or older/i);
    expect(termsView.container.textContent).toMatch(/self-attestation/i);
    expect(termsView.container.textContent).toMatch(/free of charge/i);
    termsView.unmount();

    const privacyView = renderWithProviders(<PrivacyPage />, ['/privacy']);
    expect(privacyView.container.textContent).toMatch(/user_policy_acceptances/i);
    expect(privacyView.container.textContent).toMatch(/eligibility_18_plus/i);
    expect(privacyView.container.textContent).toMatch(/accepted_at/i);
    expect(privacyView.container.textContent).toMatch(/full dates of birth and identity documents are not collected/i);
    privacyView.unmount();
  });
});
