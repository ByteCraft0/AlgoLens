/**
 * Fixture and assertion helpers for `scripts/verify-supabase-rls.mjs`.
 * Exported separately so automated tests can verify safety gates, hostname validation,
 * error classification, and false-positive prevention without network calls.
 */

import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';

export const TABLE_OWNERSHIP_COLUMNS = Object.freeze({
  profiles: 'id',
  user_preferences: 'user_id',
  user_algorithm_progress: 'user_id',
  user_saved_algorithms: 'user_id',
  user_learning_activity: 'user_id',
  user_policy_acceptances: 'user_id',
  account_deletion_challenges: 'user_id',
});

export function validateLiveVerifierEnvironment({ env = process.env, argv = process.argv } = {}) {
  const requireLive = argv.includes('--require-live');
  const confirmedIsolatedCli = argv.includes('--confirm-isolated-test-project');

  const supabaseUrl = env.SUPABASE_TEST_URL || '';
  const anonKey = String(env.SUPABASE_TEST_ANON_KEY || '').trim();
  const serviceRoleKey = String(env.SUPABASE_TEST_SERVICE_ROLE_KEY || '').trim();
  const expectedTestRef = env.SUPABASE_TEST_PROJECT_REF;
  const isProductionEnv = [env.NODE_ENV, env.ALGOLENS_ENV].some(
    value => String(value).trim().toLowerCase() === 'production'
  );
  if (isProductionEnv) {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'production_env',
      message: 'ABORTED — Refusing to run destructive test script in production mode.',
    };
  }

  if (
    expectedTestRef === 'qzbgpjqaervfmhuvgdgc' ||
    /^https:\/\/qzbgpjqaervfmhuvgdgc\.supabase\.co(?:[/:?#]|$)/i.test(supabaseUrl)
  ) {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'protected_project',
      message: 'ABORTED - algolens-dev is protected.',
    };
  }

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    const missing = [
      !supabaseUrl && 'SUPABASE_TEST_URL',
      !anonKey && 'SUPABASE_TEST_ANON_KEY',
      !serviceRoleKey && 'SUPABASE_TEST_SERVICE_ROLE_KEY',
    ].filter(Boolean);

    return {
      status: 'pending',
      exitCode: requireLive ? 1 : 0,
      missing,
      message: `Live Supabase test project credentials are not configured (${missing.join(', ')}).`,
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

  if (expectedTestRef !== 'mtvefrxhwlmtowrhqsuh') {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'unauthorized_project',
      message: 'ABORTED - Only algolens-security-test is authorized.',
    };
  }

  const expectedHostname = `${expectedTestRef}.supabase.co`;
  const origin = `https://${expectedHostname}`;
  // Compare the literal input before URL normalization can hide ports, dot segments or userinfo.
  if (supabaseUrl !== origin && supabaseUrl !== origin + '/') {
    return {
      status: 'abort',
      exitCode: 1,
      reason: 'mismatched_project_hostname',
      message: 'ABORTED - Expected the exact HTTPS origin of algolens-security-test.',
    };
  }

  return {
    status: 'ready',
    exitCode: 0,
    supabaseUrl: origin,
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

export async function expireIssuedChallenge(admin, userId, challengeToken, now = Date.now()) {
  assert.match(challengeToken, /^[0-9a-f]{64}$/, 'Malformed issued challenge');
  const hash = createHash('sha256').update(challengeToken).digest('hex');
  const result = await admin.from('account_deletion_challenges')
    .update({
      created_at: new Date(now - 120_000).toISOString(),
      expires_at: new Date(now - 60_000).toISOString(),
    })
    .eq('user_id', userId)
    .eq('token_hash', hash)
    .is('consumed_at', null)
    .select('id')
    .single();
  assert.equal(result.error, null, 'Failed to expire exactly one issued challenge');
  assert.ok(result.data?.id, 'Expected one updated challenge');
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

  // PostgREST puts HTTP status on the response and SQLSTATE on the error.
  assert.ok([401, 403].includes(result.status) && err.code === '42501',
    `${label}: expected PostgreSQL insufficient_privilege`);
}

function storageObjectMissing(error) {
  if (!error || isNetworkOrServerError(error) || ![400, 404].includes(Number(error.status))) return false;
  if (error.code === 'NoSuchKey') return true;
  const objectMessage = /^(?:object not found|the resource was not found)\.?$/i.test(error.message);
  return (!error.code || error.code === 'not_found') && objectMessage;
}

export function assertStorageRejected(result, label, { knownObject = false } = {}) {
  const err = result?.error;
  assert.ok(err && !isNetworkOrServerError(err), `${label}: expected Storage authorization error`);
  const legacyNotFound = Number(err.status) === 404 && err.code === 'not_found';
  if (knownObject && (storageObjectMissing(err) || legacyNotFound)) return;
  const denied = err.code === 'AccessDenied' || err.code === 'unauthorized' ||
    (!err.code && /^new row violates row-level security policy(?: for table "objects")?$/i.test(err.message));
  assert.ok([400, 403].includes(Number(err.status)) && denied, `${label}: unexpected Storage error`);
}

export function assertRlsFilteredEmpty(result, label) {
  assert.ok(result && typeof result === 'object', `${label}: invalid response object`);
  assert.equal(
    result.error,
    null,
    `${label}: unexpected error instead of RLS-filtered empty result (${result.error?.message})`
  );
  assert.ok(Array.isArray(result.data), `${label}: expected array data, got ${typeof result.data}`);
  assert.equal(result.data.length, 0, `${label}: expected 0 rows, got ${result.data.length}`);
}

export function assertStorageDeniedOrEmpty(result, label) {
  assert.ok(result && typeof result === 'object', `${label}: invalid storage response object`);
  if (result.error) {
    assertStorageRejected(result, label);
    return;
  }
  assert.equal(result.error, null, `${label}: incomplete Storage response`);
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
  const err = result?.error;
  assert.ok(err, `${label}: expected a user-not-found error for ${userId}`);
  assert.equal(isNetworkOrServerError(err), false, `${label}: network/server error`);
  const isUserMissing = err.code === 'user_not_found' ||
    (!err.code && /^user not found$/i.test(err.message));
  assert.ok(Number(err.status) === 404 && isUserMissing, `${label}: unexpected Auth error`);
  assert.equal(result.data?.user, null, `${label}: unexpected Auth user`);
}

export function assertStorageObjectAbsent({ downloadResult, listResult, objectPath, label }) {
  assert.ok(listResult, `${label}: missing Storage list response`);
  assert.equal(listResult.error, null, `${label}: failed listing storage prefix`);
  assert.ok(Array.isArray(listResult.data), `${label}: storage list returned non-array`);
  const fileName = objectPath.split('/').pop();
  const stillListed = listResult.data.some((item) => item?.name === fileName);
  assert.equal(stillListed, false, `${label}: storage object ${objectPath} still listed`);

  assert.ok(downloadResult?.error, `${label}: storage object ${objectPath} is still downloadable`);
  assert.equal(
    isNetworkOrServerError(downloadResult.error),
    false,
    `${label}: network/server error prevented confirming absence of ${objectPath} (${downloadResult.error.message})`
  );
  assert.ok(storageObjectMissing(downloadResult.error), `${label}: expected Storage object-not-found error`);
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
