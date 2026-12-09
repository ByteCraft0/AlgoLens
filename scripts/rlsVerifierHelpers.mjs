/**
 * Pure, deterministic helpers for `scripts/verify-supabase-rls.mjs`.
 * Exported separately so automated tests can verify safety gates, hostname validation,
 * error classification, and false-positive prevention without network calls.
 */

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

export const TABLE_OWNERSHIP_COLUMNS = Object.freeze({
  profiles: 'id',
  user_preferences: 'user_id',
  user_algorithm_progress: 'user_id',
  user_saved_algorithms: 'user_id',
  user_learning_activity: 'user_id',
  account_deletion_challenges: 'user_id',
});

export function validateLiveVerifierEnvironment({ env = process.env, argv = process.argv } = {}) {
  const requireLive = argv.includes('--require-live');
  const confirmedIsolatedCli = argv.includes('--confirm-isolated-test-project');

  const supabaseUrl = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const anonKey = String(
    env.SUPABASE_ANON_KEY ||
      env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      env.VITE_SUPABASE_ANON_KEY ||
      ''
  ).trim();
  const serviceRoleKey = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const expectedTestRef = String(env.SUPABASE_TEST_PROJECT_REF || '').trim();

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    const missing = [
      !supabaseUrl && 'SUPABASE_URL / VITE_SUPABASE_URL',
      !anonKey && 'SUPABASE_ANON_KEY / VITE_SUPABASE_PUBLISHABLE_KEY',
      !serviceRoleKey && 'SUPABASE_SERVICE_ROLE_KEY',
    ].filter(Boolean);

    return {
      status: 'pending',
      exitCode: requireLive ? 1 : 0,
      missing,
      message: `Live Supabase test project credentials are not configured (${missing.join(', ')}).`,
    };
  }

  const isProductionEnv = env.NODE_ENV === 'production' || env.ALGOLENS_ENV === 'production';
  if (isProductionEnv) {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'production_env',
      message: 'ABORTED — Refusing to run destructive test script in production mode.',
    };
  }

  const allowDestructive = env.ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST === 'true';
  const isolatedEnvConfirmed = confirmedIsolatedCli || env.ALGOLENS_TEST_ENV === 'isolated';
  if (!allowDestructive || !isolatedEnvConfirmed) {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'missing_isolated_confirmation',
      message:
        'ABORTED — Isolated test-project confirmation is required (ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST=true and --confirm-isolated-test-project or ALGOLENS_TEST_ENV=isolated).',
    };
  }

  if (!expectedTestRef || !/^[a-z0-9-]+$/i.test(expectedTestRef)) {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'missing_test_project_ref',
      message:
        'ABORTED — SUPABASE_TEST_PROJECT_REF is required and must be a valid Supabase project reference.',
    };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'invalid_supabase_url',
      message: 'ABORTED — Target Supabase URL is not a valid URL.',
    };
  }

  const expectedHostname = `${expectedTestRef.toLowerCase()}.supabase.co`;
  const actualHostname = parsedUrl.hostname.toLowerCase();
  const cleanPathname = parsedUrl.pathname.replace(/\/+$/, '');

  if (
    parsedUrl.protocol !== 'https:' ||
    actualHostname !== expectedHostname ||
    cleanPathname !== '' ||
    parsedUrl.search !== '' ||
    parsedUrl.hash !== ''
  ) {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'mismatched_project_hostname',
      message: `ABORTED — Target URL hostname (${actualHostname}) does not match exact expected isolated project hostname (${expectedHostname}).`,
    };
  }

  return {
    status: 'ready',
    exitCode: 0,
    supabaseUrl,
    anonKey,
    serviceRoleKey,
    expectedTestRef,
    expectedHostname,
  };
}

export function generateDisposablePassword() {
  // Cryptographically random 24-byte token plus character-class suffix satisfying auth policies
  return `${randomBytes(24).toString('base64url')}!Aa9`;
}

export function createDisposableFixtures() {
  const runNonce = randomBytes(16).toString('hex');
  return {
    runNonce,
    emailA: `algolens.rls.a.${runNonce}@example.invalid`,
    emailB: `algolens.rls.b.${runNonce}@example.invalid`,
    passwordA: generateDisposablePassword(),
    passwordB: generateDisposablePassword(),
    eventIdA: `evt-a-${runNonce}`,
    eventIdB: `evt-b-${runNonce}`,
    anonProbeEventId: `evt-anon-${runNonce}`,
    anonProbeSessionId: `sess-anon-${runNonce}`,
    anonProbeTokenHash: randomBytes(32).toString('hex'),
  };
}

export function isNetworkOrServerError(err) {
  if (!err) return false;
  const status = Number(err.status || err.statusCode || 0);
  if (status >= 500) return true;
  const msg = String(err.message || err.error || '').toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('network') ||
    msg.includes('econnrefused') ||
    msg.includes('etimedout') ||
    msg.includes('enotfound') ||
    msg.includes('econnreset') ||
    msg.includes('socket hang up') ||
    msg.includes('bad gateway') ||
    msg.includes('service unavailable') ||
    msg.includes('gateway timeout') ||
    msg.includes('aborted') ||
    msg.includes('timed out')
  );
}

export function assertAuthOrRlsRejection(result, label) {
  assert.ok(result && typeof result === 'object', `${label}: invalid response object`);
  assert.ok(result.error, `${label}: expected authorization/RLS error, but request succeeded`);
  const err = result.error;
  assert.equal(
    isNetworkOrServerError(err),
    false,
    `${label}: failed due to network/server error instead of authorization rejection (${err.message})`
  );

  const msg = String(err.message || err.error || '').toLowerCase();
  const code = String(err.code || '').toLowerCase();
  const status = Number(err.status || err.statusCode || 0);

  const isAuthOrRlsError =
    status === 401 ||
    status === 403 ||
    code === '42501' ||
    code.startsWith('pgrst3') ||
    msg.includes('row-level security') ||
    msg.includes('permission denied') ||
    msg.includes('not authorized') ||
    msg.includes('unauthorized') ||
    msg.includes('jwt') ||
    msg.includes('policy');

  assert.ok(
    isAuthOrRlsError,
    `${label}: failed with unexpected non-auth/RLS error (status=${status}, code=${code}, msg=${err.message})`
  );
}

export function assertRlsFilteredEmpty(result, label) {
  assert.ok(result && typeof result === 'object', `${label}: invalid response object`);
  assert.equal(
    result.error || null,
    null,
    `${label}: unexpected error instead of RLS-filtered empty result (${result.error?.message})`
  );
  assert.ok(Array.isArray(result.data), `${label}: expected array data, got ${typeof result.data}`);
  assert.equal(result.data.length, 0, `${label}: expected 0 rows, got ${result.data.length}`);
}

export function assertStorageDeniedOrEmpty(result, label) {
  assert.ok(result && typeof result === 'object', `${label}: invalid storage response object`);
  if (result.error) {
    assertAuthOrRlsRejection(result, label);
    return;
  }
  assert.ok(
    Array.isArray(result.data),
    `${label}: storage returned neither error nor array data`
  );
  assert.equal(
    result.data.length,
    0,
    `${label}: unauthorized storage operation returned ${result.data.length} affected item(s)`
  );
}

export function assertUserDeleted(result, userId, label = 'Auth user deletion check') {
  assert.ok(result && typeof result === 'object', `${label}: invalid response object`);
  if (result.error) {
    assert.equal(
      isNetworkOrServerError(result.error),
      false,
      `${label}: network/server error prevented verifying user deletion (${result.error.message})`
    );
    const status = Number(result.error.status || result.error.statusCode || 0);
    const code = String(result.error.code || '').toLowerCase();
    const msg = String(result.error.message || '').toLowerCase();
    const isNotFound =
      status === 404 || code === 'user_not_found' || msg.includes('user not found');
    assert.ok(
      isNotFound,
      `${label}: unexpected auth error (status=${status}, code=${code}, msg=${result.error.message})`
    );
  }
  assert.equal(
    result.data?.user || null,
    null,
    `${label}: user ${userId} still exists in auth.users`
  );
}

export function assertStorageObjectAbsent({ downloadResult, listResult, objectPath, label }) {
  if (listResult) {
    assert.equal(
      listResult.error || null,
      null,
      `${label}: failed listing storage prefix (${listResult.error?.message})`
    );
    assert.ok(Array.isArray(listResult.data), `${label}: storage list returned non-array`);
    const fileName = objectPath.split('/').pop();
    const stillListed = listResult.data.some((item) => item?.name === fileName);
    assert.equal(stillListed, false, `${label}: storage object ${objectPath} still listed`);
  }

  assert.ok(downloadResult?.error, `${label}: storage object ${objectPath} is still downloadable`);
  assert.equal(
    isNetworkOrServerError(downloadResult.error),
    false,
    `${label}: network/server error prevented confirming absence of ${objectPath} (${downloadResult.error.message})`
  );
  const status = Number(downloadResult.error.status || downloadResult.error.statusCode || 0);
  const msg = String(downloadResult.error.message || '').toLowerCase();
  const isNotFound =
    status === 404 ||
    status === 400 ||
    msg.includes('not found') ||
    msg.includes('no such') ||
    msg.includes('object not found');
  assert.ok(
    isNotFound,
    `${label}: unexpected storage download error (status=${status}, msg=${downloadResult.error.message})`
  );
}

export async function verifyUserIntact({ admin, userId, expected, validPngBytes }) {
  const { data: userData, error: userErr } = await admin.auth.admin.getUserById(userId);
  assert.equal(userErr, null, `Expected User ${userId} to remain intact: ${userErr?.message}`);
  assert.equal(userData?.user?.id, userId);

  const profRes = await admin.from('profiles').select('id, display_name').eq('id', userId).single();
  assert.equal(profRes.error, null, `Profile read failed for ${userId}: ${profRes.error?.message}`);
  assert.equal(profRes.data.display_name, expected.displayName);

  const prefRes = await admin
    .from('user_preferences')
    .select('user_id, theme')
    .eq('user_id', userId)
    .single();
  assert.equal(prefRes.error, null, `Preferences read failed for ${userId}: ${prefRes.error?.message}`);
  assert.equal(prefRes.data.theme, expected.theme);

  const progRes = await admin
    .from('user_algorithm_progress')
    .select('algorithm_id, status')
    .eq('user_id', userId);
  assert.equal(progRes.error, null, `Progress read failed for ${userId}: ${progRes.error?.message}`);
  assert.deepEqual(progRes.data, expected.progress);

  const savedRes = await admin
    .from('user_saved_algorithms')
    .select('algorithm_id, deleted_at')
    .eq('user_id', userId);
  assert.equal(savedRes.error, null, `Saved read failed for ${userId}: ${savedRes.error?.message}`);
  assert.equal(savedRes.data.length, expected.saved.length);
  assert.equal(savedRes.data[0].algorithm_id, expected.saved[0].algorithm_id);
  assert.equal(savedRes.data[0].deleted_at, null);

  const actRes = await admin
    .from('user_learning_activity')
    .select('event_id, algorithm_id, activity_type')
    .eq('user_id', userId);
  assert.equal(actRes.error, null, `Activity read failed for ${userId}: ${actRes.error?.message}`);
  assert.deepEqual(actRes.data, expected.activity);

  const dlRes = await admin.storage.from('avatars').download(expected.avatarPath);
  assert.equal(dlRes.error, null, `Avatar download failed for ${userId}: ${dlRes.error?.message}`);
  const actualBytes = new Uint8Array(await dlRes.data.arrayBuffer());
  assert.equal(
    Buffer.compare(Buffer.from(actualBytes), Buffer.from(validPngBytes)),
    0,
    `Avatar binary contents changed for ${userId}`
  );
}
