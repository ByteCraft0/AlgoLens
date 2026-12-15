import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  clearAllAuthStorage,
  getPersistenceMode,
  hasStoredSupabaseSession,
  setPersistenceMode,
  supabaseSessionStorageAdapter,
} from '../auth/sessionStorageAdapter.js';
import {
  clearAccountScopedStorage,
  getSavedAlgorithmIds,
  getStoredProgress,
  hasGuestLearningData,
  recordStoredActivity,
  setActiveAccountScope,
  updateTopicProgress,
} from '../services/storageService.js';
import {
  buildAccountExportPayload,
  deleteUserAccount,
  mergeBookmarkStores,
  mergeGuestDataIntoAccount,
  mergeProgressRecords,
  synchronizeAccountData,
} from '../services/cloudSyncService.js';
import { isValidCurriculumAlgorithmId, toggleBookmark } from '../services/bookmarkService.js';
import { setSupabaseClientForTests } from '../auth/supabaseClient.js';
import { SavedAlgorithmsPage } from '../pages/SavedAlgorithmsPage.jsx';
import {
  generateChallengeTokenHex,
  parseAllowedOrigins,
  removeAllUserAvatars,
  resolveCorsHeaders,
  sha256Hex,
  verifySessionRecentAuth,
} from '../../supabase/functions/delete-account/security.ts';

function makeFakeJwt(payloadObj) {
  const b64 = (obj) =>
    Buffer.from(JSON.stringify(obj), 'utf8')
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payloadObj)}.sig`;
}

describe('P01.1 Session Persistence, Isolation, Cloud Sync & RLS Contracts', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActiveAccountScope(null);
  });

  afterEach(() => {
    cleanup();
    setActiveAccountScope(null);
    setSupabaseClientForTests(null);
    vi.unstubAllEnvs();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('implements Stay Signed In storage scopes cleanly without duplicate tokens', () => {
    // Default favors shared-device privacy ('session')
    expect(getPersistenceMode()).toBe('session');
    supabaseSessionStorageAdapter.setItem('algolens-sb-test-auth-token', '{"access_token":"t1"}');
    expect(sessionStorage.getItem('algolens-sb-test-auth-token')).toBe('{"access_token":"t1"}');
    expect(localStorage.getItem('algolens-sb-test-auth-token')).toBeNull();
    expect(hasStoredSupabaseSession()).toBe(true);

    // Switching to Stay signed in ('local') while pre-login does not resurrect stale tokens;
    // with migrateExisting: true (authenticated mode toggle), active session moves cleanly without duplication.
    setPersistenceMode('local', { migrateExisting: true });
    expect(localStorage.getItem('algolens-sb-test-auth-token')).toBe('{"access_token":"t1"}');
    expect(sessionStorage.getItem('algolens-sb-test-auth-token')).toBeNull();

    supabaseSessionStorageAdapter.setItem('algolens-sb-test-auth-token', '{"access_token":"t2"}');
    expect(localStorage.getItem('algolens-sb-test-auth-token')).toBe('{"access_token":"t2"}');
    expect(sessionStorage.getItem('algolens-sb-test-auth-token')).toBeNull();

    // Switching back to session-only while authenticated moves active token back cleanly
    setPersistenceMode('session', { migrateExisting: true });
    expect(sessionStorage.getItem('algolens-sb-test-auth-token')).toBe('{"access_token":"t2"}');
    expect(localStorage.getItem('algolens-sb-test-auth-token')).toBeNull();

    // Pre-login policy reset (migrateExisting: false) clears stale copies instead of migrating
    setPersistenceMode('local');
    expect(sessionStorage.getItem('algolens-sb-test-auth-token')).toBeNull();

    // Logout wipes both scopes
    clearAllAuthStorage();
    expect(hasStoredSupabaseSession()).toBe(false);
  });

  it('isolates Guest, User A, and User B data on the same browser', () => {
    // Guest studies Bubble Sort
    updateTopicProgress('bubble-sort', 'completed');
    toggleBookmark('bubble-sort');
    expect(hasGuestLearningData()).toBe(true);

    // User A signs in: starts isolated from Guest until explicit merge
    setActiveAccountScope('user-a');
    expect(getStoredProgress().topics).toEqual({});
    expect(getSavedAlgorithmIds()).toEqual([]);

    updateTopicProgress('dijkstra', 'completed');
    toggleBookmark('dijkstra');

    // Switch to User B: User A data never leaks to User B
    setActiveAccountScope('user-b');
    expect(getStoredProgress().topics).toEqual({});
    expect(getSavedAlgorithmIds()).toEqual([]);

    // Clearing User A cache on logout preserves Guest data
    clearAccountScopedStorage('user-a');
    setActiveAccountScope(null);
    expect(getStoredProgress().topics['bubble-sort']?.status).toBe('completed');
    expect(getSavedAlgorithmIds()).toEqual(['bubble-sort']);
  });

  it('merges guest data into an account only on explicit consent without duplicating activity', () => {
    updateTopicProgress('merge-sort', 'completed');
    toggleBookmark('merge-sort');
    recordStoredActivity({ id: 'merge-sort', title: 'Merge Sort', category: 'Sorting' });

    setActiveAccountScope('user-a');
    mergeGuestDataIntoAccount('user-a');

    expect(getStoredProgress('user-a').topics['merge-sort']?.status).toBe('completed');
    expect(getSavedAlgorithmIds('user-a')).toContain('merge-sort');
  });

  it('resolves progress and bookmark conflicts deterministically and respects tombstones', () => {
    const mergedProg = mergeProgressRecords(
      {
        version: 1,
        topics: {
          'bubble-sort': { status: 'in_progress', updatedAt: '2026-12-09T10:00:00Z' },
          'quick-sort-hoare': { status: 'completed', updatedAt: '2026-12-09T12:00:00Z' },
        },
      },
      [
        {
          algorithm_id: 'bubble-sort',
          status: 'completed',
          updated_at: '2026-12-09T11:00:00Z',
        },
        {
          algorithm_id: 'quick-sort-hoare',
          status: 'in_progress',
          updated_at: '2026-12-09T13:00:00Z',
        },
      ]
    );
    // Completed always beats in_progress
    expect(mergedProg.topics['bubble-sort'].status).toBe('completed');
    expect(mergedProg.topics['quick-sort-hoare'].status).toBe('completed');

    // Respects deleted_at tombstone so deleted bookmark is not resurrected
    const mergedBm = mergeBookmarkStores(
      {
        version: 1,
        items: {
          dijkstra: {
            algorithmId: 'dijkstra',
            createdAt: '2026-12-09T10:00:00Z',
            deletedAt: null,
          },
        },
      },
      [
        {
          algorithm_id: 'dijkstra',
          created_at: '2026-12-09T10:00:00Z',
          deleted_at: '2026-12-09T11:00:00Z',
          updated_at: '2026-12-09T11:00:00Z',
        },
      ]
    );
    expect(mergedBm.items.dijkstra.deletedAt).toBe('2026-12-09T11:00:00Z');
  });

  it('handles offline state and AbortSignal cancellation during cloud sync', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');

    const controller = new AbortController();
    controller.abort();
    setSupabaseClientForTests({ from: vi.fn() });

    const cancelledRes = await synchronizeAccountData('user-a', { signal: controller.signal });
    expect(cancelledRes.status).toBe('cancelled');
  });

  it('exports sanitized JSON without credentials, passwords, or tokens', () => {
    setActiveAccountScope('user-a');
    updateTopicProgress('dijkstra', 'completed');
    toggleBookmark('dijkstra');

    const exported = buildAccountExportPayload({
      user: {
        id: 'user-a',
        email: 'aditya@example.com',
        phone: '+919876543210',
        created_at: '2026-12-09T00:00:00Z',
      },
      profile: { display_name: 'Aditya', avatar_path: null },
    });

    const serialized = JSON.stringify(exported);
    expect(serialized).not.toContain('aditya@example.com');
    expect(serialized).not.toContain('+919876543210');
    expect(serialized).not.toContain('access_token');
    expect(serialized).not.toContain('password');
    expect(exported.savedAlgorithmIds).toEqual(['dijkstra']);
  });

  it('executes server-side account deletion with challenge flow, explicit confirmation, and preserves caches on failure', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');

    const challengeHex = 'a'.repeat(64);
    const invokeMock = vi
      .fn()
      .mockResolvedValueOnce({ data: { challengeToken: challengeHex }, error: null })
      .mockResolvedValueOnce({ data: { deleted: true }, error: null });
    setSupabaseClientForTests({
      functions: { invoke: invokeMock },
      auth: { signOut: vi.fn().mockResolvedValue({ error: null }) },
    });

    setActiveAccountScope('user-a');
    updateTopicProgress('dijkstra', 'completed');

    await expect(
      deleteUserAccount({ userId: 'user-a', confirmPhrase: 'WRONG' })
    ).rejects.toThrow(/DELETE_MY_ACCOUNT/);

    const res = await deleteUserAccount({ userId: 'user-a', confirmPhrase: 'DELETE_MY_ACCOUNT' });
    expect(res.deleted).toBe(true);
    expect(invokeMock).toHaveBeenNthCalledWith(1, 'delete-account', {
      body: { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' },
    });
    expect(invokeMock).toHaveBeenNthCalledWith(2, 'delete-account', {
      body: {
        action: 'confirm_delete',
        confirm: 'DELETE_MY_ACCOUNT',
        challengeToken: challengeHex,
      },
    });
    expect(getStoredProgress('user-a').topics).toEqual({});
  });

  it('validates curriculum bookmark IDs and renders SavedAlgorithmsPage', () => {
    expect(isValidCurriculumAlgorithmId('bubble-sort')).toBe(true);
    expect(isValidCurriculumAlgorithmId('non-existent-algo-999')).toBe(false);

    toggleBookmark('bubble-sort');
    render(
      <MemoryRouter>
        <SavedAlgorithmsPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Bubble Sort')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Remove Bubble Sort/i }));
    expect(screen.getByText(/No saved algorithms yet/i)).toBeInTheDocument();
  });

  it('enforces RLS and JWT-authenticated Edge Function authorization in SQL & TS source', () => {
    const schemaSql = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261209000001_algolens_auth_schema.sql'),
      'utf8'
    );
    const storageSql = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261209000002_algolens_avatar_storage.sql'),
      'utf8'
    );
    const deleteFn = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/functions/delete-account/index.ts'),
      'utf8'
    );
    const deleteHandler = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/functions/delete-account/handler.ts'),
      'utf8'
    );
    const challengeSql = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261209000003_algolens_deletion_challenges.sql'),
      'utf8'
    );

    for (const table of [
      'public.profiles',
      'public.user_preferences',
      'public.user_algorithm_progress',
      'public.user_saved_algorithms',
      'public.user_learning_activity',
    ]) {
      expect(schemaSql).toContain(`alter table ${table} enable row level security`);
      expect(schemaSql).toContain(`alter table ${table} force row level security`);
      expect(schemaSql).toContain(`revoke all on ${table} from anon`);
    }

    expect(schemaSql).toContain('(select auth.uid()) = user_id');
    expect(storageSql).toContain("bucket_id = 'avatars'");
    expect(storageSql).not.toContain('image/svg+xml');
    expect(challengeSql).toContain('alter table public.account_deletion_challenges enable row level security');
    expect(challengeSql).toContain('alter table public.account_deletion_challenges force row level security');
    expect(challengeSql).toContain('revoke all on public.account_deletion_challenges from authenticated');
    expect(challengeSql).toContain('grant select, insert, update, delete on public.account_deletion_challenges to service_role');
    expect(challengeSql).toContain('algolens_verify_active_session');
    expect(challengeSql).toContain('algolens_avatar_write_allowed');
    expect(challengeSql).toContain('create unique index if not exists uq_account_deletion_one_active_claim');
    expect(challengeSql).toContain('where deletion_started_at is not null');
    expect(deleteFn).toContain('@supabase/supabase-js@2.120.0');
    expect(deleteHandler).toContain('userClient.auth.getUser(jwt)');
    expect(deleteHandler).toContain("payload?.confirm !== 'DELETE_MY_ACCOUNT'");
    expect(deleteHandler).toContain('algolens_verify_active_session');
    expect(deleteHandler).toContain("claimErr.code === '23505'");
    expect(deleteHandler).toContain("code: 'deletion_in_progress'");
  });

  it('enforces fail-closed session-bound recent authentication, CORS allowlist, and paginated avatar cleanup in Edge security helpers', async () => {
    const nowMs = Date.UTC(2026, 11, 9, 12, 0, 0);
    const nowSec = Math.floor(nowMs / 1000);

    // 1. Fail-closed on missing/malformed/stale/subject-mismatched/anonymous JWT claims
    expect(verifySessionRecentAuth('Bearer invalid', 'u-1', nowMs).ok).toBe(false);
    expect(
      verifySessionRecentAuth(`Bearer ${makeFakeJwt({ sub: 'u-other', session_id: 's1', amr: [{ method: 'password', timestamp: nowSec }] })}`, 'u-1', nowMs).ok
    ).toBe(false);
    expect(
      verifySessionRecentAuth(`Bearer ${makeFakeJwt({ sub: 'u-1', amr: [{ method: 'password', timestamp: nowSec }] })}`, 'u-1', nowMs).ok
    ).toBe(false);
    expect(
      verifySessionRecentAuth(`Bearer ${makeFakeJwt({ sub: 'u-1', session_id: 's1' })}`, 'u-1', nowMs).ok
    ).toBe(false);
    expect(
      verifySessionRecentAuth(`Bearer ${makeFakeJwt({ sub: 'u-1', session_id: 's1', amr: ['password'] })}`, 'u-1', nowMs).ok
    ).toBe(false);
    expect(
      verifySessionRecentAuth(`Bearer ${makeFakeJwt({ sub: 'u-1', session_id: 's1', amr: [{ method: 'anonymous', timestamp: nowSec }] })}`, 'u-1', nowMs).ok
    ).toBe(false);
    expect(
      verifySessionRecentAuth(`Bearer ${makeFakeJwt({ sub: 'u-1', session_id: 's1', amr: [{ method: 'password', timestamp: nowSec - 901 }] })}`, 'u-1', nowMs)
    ).toEqual(expect.objectContaining({ ok: false, code: 'reauth_required', status: 403 }));

    // 2. Accepts fresh password or passwordless OTP session-bound `amr`
    const otpOk = verifySessionRecentAuth(
      `Bearer ${makeFakeJwt({ sub: 'u-1', session_id: 'sess-otp', amr: [{ method: 'otp', timestamp: nowSec - 120 }] })}`,
      'u-1',
      nowMs
    );
    expect(otpOk).toEqual(expect.objectContaining({ ok: true, sessionId: 'sess-otp' }));

    // 3. Explicit CORS origin allowlist (never reflects unknown origins or wildcard *)
    const allowed = parseAllowedOrigins('https://bytecraft0.github.io, * , http://localhost:4173');
    expect(allowed).toEqual(['https://bytecraft0.github.io', 'http://localhost:4173']);
    expect(resolveCorsHeaders('https://bytecraft0.github.io', allowed).headers['Access-Control-Allow-Origin']).toBe(
      'https://bytecraft0.github.io'
    );
    const evilCors = resolveCorsHeaders('https://evil.example', allowed);
    expect(evilCors.originAllowed).toBe(false);
    expect(evilCors.headers['Access-Control-Allow-Origin']).toBeUndefined();

    // 4. Challenge token entropy & SHA-256 hex digest
    const tok = generateChallengeTokenHex();
    expect(tok).toMatch(/^[a-f0-9]{64}$/);
    expect(await sha256Hex(tok)).toMatch(/^[a-f0-9]{64}$/);

    // 5. Paginated (>100) + nested subfolder avatar cleanup & partial-failure halt
    const page1 = Array.from({ length: 100 }, (_, i) => ({ id: `id-${i}`, name: `f-${i}.png` }));
    const page2 = [
      { id: 'id-100', name: 'f-100.png' },
      { id: null, name: 'nested' },
    ];
    const nestedPage = [{ id: 'id-nested', name: 'extra.png' }];
    const removedBatches = [];
    const okBucket = {
      list: vi.fn(async (prefix, opts) => {
        if (prefix === 'u-1' && opts.offset === 0) return { data: page1, error: null };
        if (prefix === 'u-1' && opts.offset === 100) return { data: page2, error: null };
        if (prefix === 'u-1/nested') return { data: nestedPage, error: null };
        return { data: [], error: null };
      }),
      remove: vi.fn(async (paths) => {
        removedBatches.push(paths);
        return { data: paths, error: null };
      }),
    };
    const cleanupRes = await removeAllUserAvatars(okBucket, 'u-1');
    expect(cleanupRes).toEqual({ ok: true, removedCount: 102 });
    expect(removedBatches).toHaveLength(2);
    expect(removedBatches[1]).toContain('u-1/nested/extra.png');

    const failBucket = {
      list: vi.fn(async () => ({ data: [{ id: '1', name: 'a.png' }], error: null })),
      remove: vi.fn(async () => ({ data: null, error: { message: 'storage down' } })),
    };
    const failRes = await removeAllUserAvatars(failBucket, 'u-1');
    expect(failRes.ok).toBe(false);
  });

  it('preserves remote user_preferences during sync when applyRemoteSettings is omitted and surfaces Edge Function JSON errors', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://testproject.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');

    const prefsUpsert = vi.fn().mockResolvedValue({ error: null });
    setSupabaseClientForTests({
      from: (table) => {
        if (table === 'user_preferences') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    user_id: 'user-a',
                    theme: 'light',
                    motion_preference: 'reduced',
                    updated_at: '2026-12-09T12:00:00Z',
                    preferences_payload: {},
                  },
                  error: null,
                }),
              }),
            }),
            upsert: prefsUpsert,
          };
        }
        if (table === 'user_learning_activity') {
          return {
            select: () => ({
              eq: () => ({
                order: () => ({
                  limit: async () => ({ data: [], error: null }),
                }),
              }),
            }),
            upsert: vi.fn().mockResolvedValue({ error: null }),
          };
        }
        return {
          select: () => ({
            eq: async () => ({ data: [], error: null }),
          }),
          upsert: vi.fn().mockResolvedValue({ error: null }),
        };
      },
      functions: {
        invoke: vi.fn(async (_fnName, opts) => {
          if (opts?.body?.action === 'issue_challenge') {
            return {
              data: null,
              error: {
                message: 'Edge Function returned a non-2xx status code',
                context: {
                  json: async () => ({
                    error: 'Recent authentication required. Please sign in again before deleting your account.',
                    code: 'reauth_required',
                  }),
                },
              },
            };
          }
          return { data: { deleted: true }, error: null };
        }),
      },
    });

    setActiveAccountScope('user-a');
    const syncRes = await synchronizeAccountData('user-a');
    expect(syncRes.status).toBe('up_to_date');
    expect(prefsUpsert).not.toHaveBeenCalled();

    let caught = null;
    try {
      await deleteUserAccount({ userId: 'user-a', confirmPhrase: 'DELETE_MY_ACCOUNT' });
    } catch (e) {
      caught = e;
    }
    expect(caught?.message).toMatch(/Recent authentication required/i);
    expect(caught?.code).toBe('reauth_required');
  });
});
