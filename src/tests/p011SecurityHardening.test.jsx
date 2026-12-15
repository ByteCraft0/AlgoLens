import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { createDeleteAccountHandler } from '../../supabase/functions/delete-account/handler.ts';
import {
  DELETION_CHALLENGE_TTL_MS,
  MAX_CHALLENGES_PER_USER_WINDOW,
} from '../../supabase/functions/delete-account/security.ts';
import {
  TABLE_OWNERSHIP_COLUMNS,
  assertAuthOrRlsRejection,
  assertRlsFilteredEmpty,
  assertStorageDeniedOrEmpty,
  assertStorageObjectAbsent,
  assertUserDeleted,
  createDisposableFixtures,
  validateLiveVerifierEnvironment,
  verifyUserIntact,
} from '../../scripts/rlsVerifierHelpers.mjs';

function makeFakeJwt(payloadObj) {
  const b64 = (obj) =>
    Buffer.from(JSON.stringify(obj), 'utf8')
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payloadObj)}.sig`;
}

/**
 * Deterministic in-memory Supabase Edge Function simulator (local mocks only — NOT live infrastructure).
 * Models atomic single-row UPDATE semantics on `account_deletion_challenges`, `auth.users`,
 * `auth.sessions`, and `avatars` storage so concurrency & recovery paths can be tested deterministically.
 */
function createMockSupabaseHarness({ initialNowMs = Date.UTC(2026, 11, 9, 12, 0, 0) } = {}) {
  let nowMs = initialNowMs;
  let challengeSeq = 1;

  const users = new Map([
    ['user-a', { id: 'user-a', email: 'a@example.invalid', banned_until: null }],
    ['user-b', { id: 'user-b', email: 'b@example.invalid', banned_until: null }],
  ]);

  const activeSessions = new Set([
    'user-a:sess-a1',
    'user-a:sess-a2',
    'user-b:sess-b1',
  ]);

  // Map of fullPath -> Uint8Array
  const storageObjects = new Map([
    ['user-a/avatar.png', new Uint8Array([1, 2, 3])],
    ['user-a/nested/extra.png', new Uint8Array([4, 5, 6])],
    ['user-b/keep.png', new Uint8Array([7, 8, 9])],
  ]);

  const challenges = [];
  const callLog = {
    storageList: [],
    storageRemove: [],
    deleteUser: [],
    invalidateCalls: 0,
  };

  const faults = {
    invalidateError: null,
    pruneError: null,
    storageListError: null,
    storageRemoveFailOnCall: null,
    deleteUserError: null,
    rollbackError: null,
    concurrentUploadOnPreDeleteSweep: null,
    preStorageDelayMs: 0,
  };

  function matchFilters(row, filters) {
    return filters.every((f) => {
      const val = row[f.col];
      if (f.op === 'eq') return val === f.val;
      if (f.op === 'is') return f.val === null ? val === null : val === f.val;
      if (f.op === 'not_is_null') return val !== null && val !== undefined;
      if (f.op === 'gt') return Date.parse(val) > Date.parse(f.val);
      if (f.op === 'lte') return Date.parse(val) <= Date.parse(f.val);
      if (f.op === 'lt') return Number(val) < Number(f.val);
      return true;
    });
  }

  function makeQueryBuilder(tableName) {
    const state = {
      op: 'select',
      payload: null,
      filters: [],
      selectOpts: null,
      wantSingle: false,
    };

    const builder = {
      select(_cols = '*', opts = null) {
        if (state.op === 'select') state.selectOpts = opts;
        return builder;
      },
      insert(row) {
        state.op = 'insert';
        state.payload = row;
        return builder;
      },
      update(patch) {
        state.op = 'update';
        state.payload = patch;
        return builder;
      },
      delete() {
        state.op = 'delete';
        return builder;
      },
      eq(col, val) {
        state.filters.push({ op: 'eq', col, val });
        return builder;
      },
      is(col, val) {
        state.filters.push({ op: 'is', col, val });
        return builder;
      },
      not(col, opName, val) {
        if (opName === 'is' && val === null) {
          state.filters.push({ op: 'not_is_null', col });
        }
        return builder;
      },
      gt(col, val) {
        state.filters.push({ op: 'gt', col, val });
        return builder;
      },
      lte(col, val) {
        state.filters.push({ op: 'lte', col, val });
        return builder;
      },
      lt(col, val) {
        state.filters.push({ op: 'lt', col, val });
        return builder;
      },
      limit() {
        return builder;
      },
      maybeSingle() {
        state.wantSingle = true;
        return execute();
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
    };

    async function execute() {
      if (tableName !== 'account_deletion_challenges') {
        return { data: null, error: { message: `Unknown table ${tableName}` } };
      }

      if (state.op === 'insert') {
        const nowIso = new Date(nowMs).toISOString();
        const row = {
          id: `chal-${challengeSeq++}`,
          created_at: nowIso,
          consumed_at: null,
          deletion_started_at: null,
          attempt_count: 0,
          ...state.payload,
        };
        challenges.push(row);
        return { data: row, error: null };
      }

      if (state.op === 'delete') {
        if (faults.pruneError) {
          return { data: null, error: faults.pruneError };
        }
        for (let i = challenges.length - 1; i >= 0; i -= 1) {
          if (matchFilters(challenges[i], state.filters)) {
            challenges.splice(i, 1);
          }
        }
        return { data: [], error: null };
      }

      if (state.op === 'update') {
        const isInvalidate =
          Object.prototype.hasOwnProperty.call(state.payload, 'consumed_at') &&
          !Object.prototype.hasOwnProperty.call(state.payload, 'deletion_started_at') &&
          !Object.prototype.hasOwnProperty.call(state.payload, 'attempt_count');
        if (isInvalidate) {
          callLog.invalidateCalls += 1;
          if (faults.invalidateError) {
            return { data: null, error: faults.invalidateError };
          }
        }
        const isRollbackOrLockClear = Object.prototype.hasOwnProperty.call(
          state.payload,
          'attempt_count'
        );
        if (isRollbackOrLockClear && faults.rollbackError) {
          return { data: null, error: faults.rollbackError };
        }

        const updated = [];
        for (const row of challenges) {
          if (matchFilters(row, state.filters)) {
            Object.assign(row, state.payload);
            updated.push({ ...row });
          }
        }
        if (state.wantSingle) {
          return { data: updated[0] || null, error: null };
        }
        return { data: updated, error: null };
      }

      const matched = challenges.filter((r) => matchFilters(r, state.filters)).map((r) => ({ ...r }));
      if (state.selectOpts?.head) {
        return { data: null, count: matched.length, error: null };
      }
      if (state.wantSingle) {
        return { data: matched[0] || null, error: null };
      }
      return { data: matched, error: null };
    }

    return builder;
  }

  let removeCallIndex = 0;

  const handler = createDeleteAccountHandler({
    nowMs: () => nowMs,
    getEnv: (name) => {
      const envMap = {
        SUPABASE_URL: 'https://testref.supabase.co',
        SUPABASE_ANON_KEY: 'sb_publishable_mock',
        SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_mock',
        ALLOWED_ORIGINS: 'https://bytecraft0.github.io,http://localhost:5173',
      };
      return envMap[name];
    },
    createUserClient: () => ({
      auth: {
        async getUser(jwt) {
          const parts = String(jwt || '').split('.');
          if (parts.length !== 3) {
            return { data: { user: null }, error: { message: 'Invalid JWT' } };
          }
          try {
            const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
            const u = users.get(payload.sub);
            if (!u) {
              return { data: { user: null }, error: { message: 'User from sub claim in JWT does not exist' } };
            }
            return { data: { user: { ...u } }, error: null };
          } catch {
            return { data: { user: null }, error: { message: 'Malformed JWT' } };
          }
        },
      },
    }),
    createAdminClient: () => ({
      from: (table) => makeQueryBuilder(table),
      async rpc(fn, params) {
        if (fn === 'algolens_verify_active_session') {
          const key = `${params.p_user_id}:${params.p_session_id}`;
          return { data: activeSessions.has(key), error: null };
        }
        return { data: null, error: { message: `Unknown RPC ${fn}` } };
      },
      storage: {
        from: () => ({
          async list(prefix, opts = {}) {
            callLog.storageList.push({ prefix, opts });
            if (faults.preStorageDelayMs > 0) {
              await new Promise((r) => setTimeout(r, faults.preStorageDelayMs));
            }
            if (faults.storageListError) {
              return { data: null, error: faults.storageListError };
            }
            const limit = opts.limit || 100;
            const offset = opts.offset || 0;
            const prefixWithSlash = `${prefix}/`;
            const entriesMap = new Map();

            for (const fullPath of storageObjects.keys()) {
              if (!fullPath.startsWith(prefixWithSlash)) continue;
              const rest = fullPath.slice(prefixWithSlash.length);
              const slashIdx = rest.indexOf('/');
              if (slashIdx === -1) {
                entriesMap.set(rest, { id: `obj-${rest}`, name: rest });
              } else {
                const folderName = rest.slice(0, slashIdx);
                if (!entriesMap.has(folderName)) {
                  entriesMap.set(folderName, { id: null, name: folderName });
                }
              }
            }

            const allEntries = Array.from(entriesMap.values());
            return { data: allEntries.slice(offset, offset + limit), error: null };
          },
          async remove(paths) {
            removeCallIndex += 1;
            callLog.storageRemove.push(paths);
            if (
              faults.storageRemoveFailOnCall !== null &&
              removeCallIndex === faults.storageRemoveFailOnCall
            ) {
              return { data: null, error: { message: 'Simulated partial storage failure' } };
            }
            for (const p of paths) {
              storageObjects.delete(p);
            }
            if (faults.concurrentUploadOnPreDeleteSweep) {
              const { path: uploadPath, bytes } = faults.concurrentUploadOnPreDeleteSweep;
              faults.concurrentUploadOnPreDeleteSweep = null;
              storageObjects.set(uploadPath, bytes);
            }
            return { data: paths.map((name) => ({ name })), error: null };
          },
        }),
      },
      auth: {
        admin: {
          async deleteUser(userId) {
            callLog.deleteUser.push(userId);
            if (faults.deleteUserError) {
              return { error: faults.deleteUserError };
            }
            users.delete(userId);
            for (const key of Array.from(activeSessions)) {
              if (key.startsWith(`${userId}:`)) activeSessions.delete(key);
            }
            for (let i = challenges.length - 1; i >= 0; i -= 1) {
              if (challenges[i].user_id === userId) challenges.splice(i, 1);
            }
            return { error: null };
          },
        },
      },
    }),
  });

  async function invoke(jwt, body, origin = 'http://localhost:5173') {
    const headers = { 'Content-Type': 'application/json' };
    if (origin) headers.Origin = origin;
    if (jwt !== null && jwt !== undefined) headers.Authorization = `Bearer ${jwt}`;
    const req = new Request('https://testref.supabase.co/functions/v1/delete-account', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const resp = await handler(req);
    const json = await resp.json().catch(() => ({}));
    return { status: resp.status, body: json };
  }

  return {
    invoke,
    users,
    activeSessions,
    storageObjects,
    challenges,
    callLog,
    faults,
    advanceTimeMs: (ms) => {
      nowMs += ms;
    },
    getNowSec: () => Math.floor(nowMs / 1000),
  };
}

describe('P01.1 Security Hardening Regression Suite (Deterministic Local Mocks — Not Live Infra)', () => {
  let harness;
  let tokenA1;
  let tokenA2;
  let tokenB1;

  beforeEach(() => {
    harness = createMockSupabaseHarness();
    const nowSec = harness.getNowSec();
    tokenA1 = makeFakeJwt({
      sub: 'user-a',
      session_id: 'sess-a1',
      exp: nowSec + 3600,
      amr: [{ method: 'password', timestamp: nowSec - 30 }],
    });
    tokenA2 = makeFakeJwt({
      sub: 'user-a',
      session_id: 'sess-a2',
      exp: nowSec + 3600,
      amr: [{ method: 'otp', timestamp: nowSec - 30 }],
    });
    tokenB1 = makeFakeJwt({
      sub: 'user-b',
      session_id: 'sess-b1',
      exp: nowSec + 3600,
      amr: [{ method: 'password', timestamp: nowSec - 30 }],
    });
  });

  it('rejects missing, invalid, expired, revoked-session, unsupported-method, and stale auth claims with zero destructive ops', async () => {
    const nowSec = harness.getNowSec();

    // Missing / invalid header
    expect((await harness.invoke(null, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' })).status).toBe(401);
    expect((await harness.invoke('not-a-jwt', { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' })).status).toBe(401);

    // Expired JWT exp
    const expiredJwt = makeFakeJwt({
      sub: 'user-a',
      session_id: 'sess-a1',
      exp: nowSec - 10,
      amr: [{ method: 'password', timestamp: nowSec - 20 }],
    });
    expect((await harness.invoke(expiredJwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' })).status).toBe(401);

    // Unsupported authentication methods
    for (const method of ['anonymous', 'unverified', 'token_refresh', 'custom_fake']) {
      const badMethodJwt = makeFakeJwt({
        sub: 'user-a',
        session_id: 'sess-a1',
        exp: nowSec + 3600,
        amr: [{ method, timestamp: nowSec - 10 }],
      });
      const res = await harness.invoke(badMethodJwt, {
        action: 'issue_challenge',
        confirm: 'DELETE_MY_ACCOUNT',
      });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('reauth_required');
    }

    // Stale password + fresh unsupported method must fail closed
    const mixedStaleJwt = makeFakeJwt({
      sub: 'user-a',
      session_id: 'sess-a1',
      exp: nowSec + 3600,
      amr: [
        { method: 'password', timestamp: nowSec - 1000 },
        { method: 'token_refresh', timestamp: nowSec - 5 },
      ],
    });
    const staleRes = await harness.invoke(mixedStaleJwt, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(staleRes.status).toBe(403);
    expect(staleRes.body.code).toBe('reauth_required');

    // Session revoked in auth.sessions even though JWT hasn't expired
    harness.activeSessions.delete('user-a:sess-a1');
    const revokedRes = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(revokedRes.status).toBe(401);
    expect(revokedRes.body.code).toBe('session_revoked');

    expect(harness.callLog.storageRemove).toHaveLength(0);
    expect(harness.callLog.deleteUser).toHaveLength(0);
  });

  it('enforces expired, replayed, cross-account, and cross-session challenge rejection without destructive side effects', async () => {
    const issued = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(issued.status).toBe(200);
    const challengeToken = issued.body.challengeToken;

    // Cross-account replay (User B attempts User A's token)
    const crossAccount = await harness.invoke(tokenB1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken,
    });
    expect(crossAccount.status).toBe(403);
    expect(crossAccount.body.code).toBe('invalid_challenge');

    // Cross-session replay (User A Session 2 attempts Session 1's token)
    const crossSession = await harness.invoke(tokenA2, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken,
    });
    expect(crossSession.status).toBe(403);
    expect(crossSession.body.code).toBe('invalid_challenge');

    expect(harness.callLog.storageList).toHaveLength(0);
    expect(harness.callLog.storageRemove).toHaveLength(0);
    expect(harness.callLog.deleteUser).toHaveLength(0);

    // Expired challenge
    harness.advanceTimeMs(DELETION_CHALLENGE_TTL_MS + 1000);
    const expiredResp = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken,
    });
    expect(expiredResp.status).toBe(403);
    expect(expiredResp.body.code).toBe('challenge_expired');
    expect(harness.callLog.storageList).toHaveLength(0);
    expect(harness.callLog.deleteUser).toHaveLength(0);

    // Replayed challenge after superseding with a fresh issue_challenge
    const issued2 = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(issued2.status).toBe(200);
    const issued3 = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(issued3.status).toBe(200);

    const replaySuperseded = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issued2.body.challengeToken,
    });
    expect(replaySuperseded.status).toBe(403);
    expect(replaySuperseded.body.code).toBe('invalid_challenge');

    // Valid confirm_delete succeeds and leaves User B completely intact
    const okDel = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issued3.body.challengeToken,
    });
    expect(okDel.status).toBe(200);
    expect(okDel.body.deleted).toBe(true);
    expect(harness.users.has('user-a')).toBe(false);
    expect(harness.users.has('user-b')).toBe(true);
    expect(harness.storageObjects.has('user-b/keep.png')).toBe(true);
    expect(harness.storageObjects.has('user-a/avatar.png')).toBe(false);
    expect(harness.storageObjects.has('user-a/nested/extra.png')).toBe(false);

    // Replaying consumed challenge after deletion is rejected
    const replayAfterDelete = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issued3.body.challengeToken,
    });
    expect(replayAfterDelete.status).toBe(401);
  });

  it('prevents concurrent challenge consumption and eliminates concurrent avatar upload orphans', async () => {
    const issued = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(issued.status).toBe(200);

    // Simulate slow storage sweep + concurrent avatar upload during deletion window
    harness.faults.preStorageDelayMs = 20;
    harness.faults.concurrentUploadOnPreDeleteSweep = {
      path: 'user-a/race-upload.png',
      bytes: new Uint8Array([9, 9, 9]),
    };

    const [r1, r2] = await Promise.all([
      harness.invoke(tokenA1, {
        action: 'confirm_delete',
        confirm: 'DELETE_MY_ACCOUNT',
        challengeToken: issued.body.challengeToken,
      }),
      harness.invoke(tokenA1, {
        action: 'confirm_delete',
        confirm: 'DELETE_MY_ACCOUNT',
        challengeToken: issued.body.challengeToken,
      }),
    ]);

    const sorted = [r1, r2].sort((a, b) => a.status - b.status);
    expect(sorted[0].status).toBe(200);
    expect(sorted[1].status).toBe(409); // Second concurrent request blocked by active deletion_started_at lock
    expect(harness.callLog.deleteUser).toEqual(['user-a']);
    // Post-delete final sweep must remove the object uploaded mid-deletion
    expect(harness.storageObjects.has('user-a/race-upload.png')).toBe(false);
    expect(harness.storageObjects.has('user-b/keep.png')).toBe(true);
  });

  it('handles challenge invalidation errors and enforces bounded challenge issuance quota', async () => {
    harness.faults.invalidateError = { message: 'DB write failed' };
    const failedIssue = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(failedIssue.status).toBe(500);
    expect(harness.challenges).toHaveLength(0);

    harness.faults.invalidateError = null;
    for (let i = 0; i < MAX_CHALLENGES_PER_USER_WINDOW; i += 1) {
      const res = await harness.invoke(tokenA1, {
        action: 'issue_challenge',
        confirm: 'DELETE_MY_ACCOUNT',
      });
      expect(res.status).toBe(200);
    }

    const throttled = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(throttled.status).toBe(429);
    expect(throttled.body.code).toBe('rate_limit_exceeded');
  });

  it('performs safe bounded recovery on partial storage cleanup failure and auth deletion failure', async () => {
    // 1. Partial storage failure: chunk fails -> deleteUser NOT called, 1 bounded retry allowed then burned
    const issued1 = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(issued1.status).toBe(200);

    harness.faults.storageRemoveFailOnCall = 1;
    const failStorage1 = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issued1.body.challengeToken,
    });
    expect(failStorage1.status).toBe(500);
    expect(failStorage1.body.code).toBe('storage_cleanup_failed_retryable');
    expect(harness.callLog.deleteUser).toHaveLength(0);

    // Retry also fails on call 2 -> recovery budget exhausted, challenge permanently consumed
    harness.faults.storageRemoveFailOnCall = 2;
    const failStorage2 = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issued1.body.challengeToken,
    });
    expect(failStorage2.status).toBe(500);
    expect(failStorage2.body.code).toBe('storage_cleanup_failed');
    expect(harness.callLog.deleteUser).toHaveLength(0);

    // 3rd attempt with same token is rejected (bounded recovery)
    harness.faults.storageRemoveFailOnCall = null;
    const replayBurned = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issued1.body.challengeToken,
    });
    expect(replayBurned.status).toBe(403);
    expect(replayBurned.body.code).toBe('invalid_challenge');

    // 2. Auth deleteUser failure -> bounded rollback + explicit rollback-error handling
    const issued2 = await harness.invoke(tokenA1, {
      action: 'issue_challenge',
      confirm: 'DELETE_MY_ACCOUNT',
    });
    expect(issued2.status).toBe(200);
    harness.faults.deleteUserError = { message: 'Auth admin unavailable' };
    const authFail1 = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issued2.body.challengeToken,
    });
    expect(authFail1.status).toBe(500);
    expect(authFail1.body.code).toBe('auth_delete_failed_retryable');
    expect(harness.users.has('user-a')).toBe(true);

    // Recovery succeeds on retry when deleteUser recovers
    harness.faults.deleteUserError = null;
    const authRetryOk = await harness.invoke(tokenA1, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issued2.body.challengeToken,
    });
    expect(authRetryOk.status).toBe(200);
    expect(harness.users.has('user-a')).toBe(false);
  });

  it('validates test-project reference, exact hostname, and non-network error gates in RLS verifier helpers', async () => {
    const baseEnv = {
      SUPABASE_TEST_URL: 'https://mtvefrxhwlmtowrhqsuh.supabase.co',
      SUPABASE_TEST_ANON_KEY: 'anon-key',
      SUPABASE_TEST_SERVICE_ROLE_KEY: 'service-role-key',
      SUPABASE_TEST_PROJECT_REF: 'mtvefrxhwlmtowrhqsuh',
      ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST: 'true',
      ALGOLENS_TEST_ENV: 'isolated',
    };

    // Ready when exact hostname + ref + isolated gates match
    expect(validateLiveVerifierEnvironment({ env: baseEnv, argv: [] }).status).toBe('ready');

    // Missing test-project ref -> ABORT
    expect(
      validateLiveVerifierEnvironment({
        env: { ...baseEnv, SUPABASE_TEST_PROJECT_REF: '' },
        argv: [],
      })
    ).toEqual(expect.objectContaining({ status: 'abort', exitCode: 1, reason: 'missing_test_project_ref' }));

    // Mismatched / lookalike hostname -> ABORT before any network request
    expect(
      validateLiveVerifierEnvironment({
        env: { ...baseEnv, SUPABASE_TEST_URL: 'https://mtvefrxhwlmtowrhqsuh.evil.example' },
        argv: [],
      })
    ).toEqual(
      expect.objectContaining({ status: 'abort', exitCode: 1, reason: 'mismatched_project_hostname' })
    );
    expect(
      validateLiveVerifierEnvironment({
        env: { ...baseEnv, SUPABASE_TEST_URL: 'https://otherref.supabase.co' },
        argv: [],
      })
    ).toEqual(
      expect.objectContaining({ status: 'abort', exitCode: 1, reason: 'mismatched_project_hostname' })
    );

    // Production environment rejected
    expect(
      validateLiveVerifierEnvironment({
        env: { ...baseEnv, NODE_ENV: 'production' },
        argv: [],
      })
    ).toEqual(expect.objectContaining({ status: 'abort', exitCode: 1, reason: 'production_env' }));

    // Unrelated network / 5xx errors must NEVER pass negative auth or deletion checks
    expect(() =>
      assertAuthOrRlsRejection({ error: { message: 'fetch failed' } }, 'Anon SELECT')
    ).toThrow(/network\/server error/i);
    expect(() =>
      assertAuthOrRlsRejection({ error: { status: 503, message: 'Service Unavailable' } }, 'Anon')
    ).toThrow(/network\/server error/i);
    expect(() =>
      assertRlsFilteredEmpty({ data: null, error: { message: 'ECONNRESET' } }, 'Cross-account')
    ).toThrow(/unexpected error/i);
    expect(() =>
      assertUserDeleted({ data: { user: null }, error: { status: 500, message: 'Internal error' } }, 'u1')
    ).toThrow(/network\/server error/i);
    expect(() =>
      assertStorageObjectAbsent({
        downloadResult: { data: null, error: { status: 503, message: 'Service Unavailable' } },
        listResult: { data: [], error: null },
        objectPath: 'u1/a.png',
        label: 'Avatar absent',
      })
    ).toThrow(/network\/server error/i);

    // Legitimate RLS-filtered empty storage responses & 404 absence pass cleanly
    expect(() =>
      assertStorageDeniedOrEmpty({ data: [], error: null }, 'User B remove User A avatar')
    ).not.toThrow();
    expect(() =>
      assertStorageDeniedOrEmpty(
        { data: null, error: { status: 403, message: 'new row violates row-level security policy' } },
        'User B upload'
      )
    ).not.toThrow();
    expect(() =>
      assertStorageDeniedOrEmpty({ data: [{ name: 'a.png' }], error: null }, 'Unexpected success')
    ).toThrow(/affected item/);
    expect(() =>
      assertUserDeleted({ data: { user: null }, error: { status: 404, message: 'User not found' } }, 'u1')
    ).not.toThrow();

    // Cryptographically random fixtures are distinct across calls & ownership columns match schema
    const fix1 = createDisposableFixtures();
    const fix2 = createDisposableFixtures();
    expect(fix1.passwordA).not.toBe(fix1.passwordB);
    expect(fix1.passwordA).not.toBe(fix2.passwordA);
    expect(TABLE_OWNERSHIP_COLUMNS.profiles).toBe('id');
    expect(TABLE_OWNERSHIP_COLUMNS.user_preferences).toBe('user_id');

    // verifyUserIntact detects tampering of unrelated User B data
    const pngBytes = new Uint8Array([137, 80, 78, 71]);
    const mockAdminForB = {
      auth: { admin: { getUserById: async () => ({ data: { user: { id: 'user-b' } }, error: null }) } },
      from: (t) => ({
        select: () => ({
          eq: () => {
            if (t === 'profiles') return { single: async () => ({ data: { id: 'user-b', display_name: 'TAMPERED' }, error: null }) };
            if (t === 'user_preferences') return { single: async () => ({ data: { user_id: 'user-b', theme: 'dark' }, error: null }) };
            return Promise.resolve({ data: [], error: null });
          },
        }),
      }),
      storage: { from: () => ({ download: async () => ({ data: { arrayBuffer: async () => pngBytes.buffer }, error: null }) }) },
    };

    await expect(
      verifyUserIntact({
        admin: mockAdminForB,
        userId: 'user-b',
        expected: {
          displayName: 'RLS User B',
          theme: 'dark',
          progress: [{ algorithm_id: 'dijkstra', status: 'completed' }],
          saved: [{ algorithm_id: 'merge-sort', deleted_at: null }],
          activity: [{ event_id: 'e1', algorithm_id: 'dijkstra', activity_type: 'workspace_visit' }],
          avatarPath: 'user-b/keep.png',
        },
        validPngBytes: pngBytes,
      })
    ).rejects.toThrow();
  });

  it('keeps email templates free of malformed UTF-8 and aligns 6-digit OTP & port 5174 docs', () => {
    const templatesDir = path.resolve(process.cwd(), 'supabase/templates');
    for (const file of fs.readdirSync(templatesDir)) {
      const content = fs.readFileSync(path.join(templatesDir, file), 'utf8');
      expect(content).toContain('<meta charset="UTF-8"');
      expect(content).not.toMatch(/\uFFFD|\u00e2\u20ac|\u00c3/);
    }

    const setupGuide = fs.readFileSync(
      path.resolve(process.cwd(), 'docs/SUPABASE_SETUP_GUIDE.md'),
      'utf8'
    );
    expect(setupGuide).toContain('Email OTP length');
    expect(setupGuide).toContain('6');
    expect(setupGuide).toContain('http://localhost:5174/#/auth/callback');
    expect(setupGuide).toContain('http://localhost:5174/#/reset-password');
    expect(setupGuide).toContain('VITE_AUTH_PHONE_ENABLED=false');
  });

  it('releases expired interrupted deletion locks without permitting replay of consumed challenges', async () => {
    const harness = createMockSupabaseHarness();
    const initialNow = Date.UTC(2026, 11, 9, 12, 0, 0);
    const jwt = makeFakeJwt({
      sub: 'user-a',
      session_id: 'sess-a1',
      exp: Math.floor(initialNow / 1000) + 3600,
      amr: [{ method: 'password', timestamp: Math.floor(initialNow / 1000) - 30 }],
    });

    const firstRes = await harness.invoke(jwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' });
    expect(firstRes.status).toBe(200);
    const { challengeToken: staleToken } = firstRes.body;

    // Simulate an interrupted Edge Function crash leaving deletion_started_at set
    harness.challenges[0].consumed_at = new Date(initialNow + 10_000).toISOString();
    harness.challenges[0].deletion_started_at = new Date(initialNow + 10_000).toISOString();

    // While within TTL (+60s), concurrent issue_challenge is still blocked (409)
    harness.advanceTimeMs(60_000);
    const lockedRes = await harness.invoke(jwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' });
    expect(lockedRes.status).toBe(409);

    // Once past the 5-minute TTL (+6m total), stale lock is cleared and a new challenge can be issued
    harness.advanceTimeMs(5 * 60_000);
    const recoveredRes = await harness.invoke(jwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' });
    expect(recoveredRes.status).toBe(200);
    expect(recoveredRes.body.challengeToken).not.toBe(staleToken);
    expect(harness.challenges).toHaveLength(1);
    expect(harness.challenges[0].deletion_started_at).toBeNull();

    // Stale/consumed challenge token remains rejected
    const replayRes = await harness.invoke(jwt, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: staleToken,
    });
    expect(replayRes.status).toBe(403);
  });

  it('protects an active deletion lock within the 60s operation lease even if challenge expires', async () => {
    const harness = createMockSupabaseHarness();
    const initialNow = Date.UTC(2026, 11, 9, 12, 0, 0);
    const jwt = makeFakeJwt({
      sub: 'user-a',
      session_id: 'sess-a1',
      exp: Math.floor(initialNow / 1000) + 3600,
      amr: [{ method: 'password', timestamp: Math.floor(initialNow / 1000) - 30 }],
    });

    const firstRes = await harness.invoke(jwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' });
    expect(firstRes.status).toBe(200);

    // Claimed at t = 4m55s (5s before 5m challenge expiry)
    const claimMs = initialNow + 4 * 60_000 + 55_000;
    harness.challenges[0].consumed_at = new Date(claimMs).toISOString();
    harness.challenges[0].deletion_started_at = new Date(claimMs).toISOString();

    // At t = 5m10s, challenge is past expires_at, but operation lease is only 15s old (< 60s)
    harness.advanceTimeMs(5 * 60_000 + 10_000);
    const blockedRes = await harness.invoke(jwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' });
    expect(blockedRes.status).toBe(409);
    expect(harness.challenges[0].deletion_started_at).not.toBeNull();

    // At t = 6m05s, both challenge TTL and 60s operation lease have expired -> safely released
    harness.advanceTimeMs(55_000);
    const releasedRes = await harness.invoke(jwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' });
    expect(releasedRes.status).toBe(200);
    expect(harness.challenges[0].deletion_started_at).toBeNull();
  });

  it('rejects a stale earlier deletion operation if its 60s lease expires while another operation acquires the lock', async () => {
    const harness = createMockSupabaseHarness();
    const initialNow = Date.UTC(2026, 11, 9, 12, 0, 0);
    const jwt = makeFakeJwt({
      sub: 'user-a',
      session_id: 'sess-a1',
      exp: Math.floor(initialNow / 1000) + 3600,
      amr: [{ method: 'password', timestamp: Math.floor(initialNow / 1000) - 30 }],
    });

    const issueA = await harness.invoke(jwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' });
    expect(issueA.status).toBe(200);

    // Simulate Operation A stalling during storage list (>60s), during which Operation B claims a new lock
    let triggeredB = false;
    harness.faults.preStorageDelayMs = 40;
    const origList = harness.callLog.storageList;
    const origAdvance = harness.advanceTimeMs;
    const opAPromise = (async () => {
      // Advance clock past 60s right after Operation A starts storage cleanup
      setTimeout(() => {
        if (!triggeredB) {
          triggeredB = true;
          origAdvance(65_000);
        }
      }, 10);
      return harness.invoke(jwt, {
        action: 'confirm_delete',
        confirm: 'DELETE_MY_ACCOUNT',
        challengeToken: issueA.body.challengeToken,
      });
    })();

    const opARes = await opAPromise;
    expect(origList.length).toBeGreaterThan(0);
    expect(opARes.status).toBe(409);
    expect(opARes.body.code).toBe('deletion_lease_lost');
    // Operation A MUST NOT call auth.admin.deleteUser after losing its lease
    expect(harness.callLog.deleteUser).toHaveLength(0);
  });

  it('handles auth.admin.deleteUser 404 User not found idempotently while holding a valid lease', async () => {
    const harness = createMockSupabaseHarness();
    const initialNow = Date.UTC(2026, 11, 9, 12, 0, 0);
    const jwt = makeFakeJwt({
      sub: 'user-a',
      session_id: 'sess-a1',
      exp: Math.floor(initialNow / 1000) + 3600,
      amr: [{ method: 'password', timestamp: Math.floor(initialNow / 1000) - 30 }],
    });

    const issueRes = await harness.invoke(jwt, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' });
    expect(issueRes.status).toBe(200);

    harness.faults.deleteUserError = { status: 404, message: 'User not found' };
    const confirmRes = await harness.invoke(jwt, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issueRes.body.challengeToken,
    });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.deleted).toBe(true);
    expect(confirmRes.body.alreadyDeleted).toBe(true);
  });
});
