/**
 * AlgoLens Live Supabase RLS, Private Storage & Account Deletion Integration Verifier
 *
 * Executes live two-user (User A vs User B) and anonymous authorization checks
 * against an explicitly confirmed isolated development/test Supabase project.
 *
 * Safety guarantees:
 * - Refuses to run destructive tests unless BOTH:
 *   1) ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST=true
 *   2) --confirm-isolated-test-project CLI flag OR ALGOLENS_TEST_ENV=isolated
 * - Blocks execution if NODE_ENV=production or ALGOLENS_ENV=production.
 * - Requires SUPABASE_TEST_PROJECT_REF and validates the exact expected project
 *   hostname (<ref>.supabase.co) BEFORE creating any client or making network calls.
 * - Operates exclusively on cryptographically random disposable test identities
 *   and tracked records created during the current execution.
 * - Never issues broad or unscoped DELETE/UPDATE queries.
 * - Never prints service-role keys, anon keys, disposable passwords, or access tokens.
 * - Prints PASS only after all assertions and independent cleanup checks succeed.
 *
 * Usage:
 *   node scripts/verify-supabase-rls.mjs
 *   ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST=true SUPABASE_TEST_PROJECT_REF=mtvefrxhwlmtowrhqsuh node scripts/verify-supabase-rls.mjs --require-live --confirm-isolated-test-project
 */

import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import {
  POLICY_ACCEPTANCE_SOURCES,
  POLICY_TYPES,
  POLICY_VERSIONS,
} from '../src/auth/policyConfig.js';
import {
  TABLE_OWNERSHIP_COLUMNS,
  assertAuthOrRlsRejection,
  assertRlsFilteredEmpty,
  assertStorageDeniedOrEmpty,
  assertStorageRejected,
  assertStorageObjectAbsent,
  assertUserDeleted,
  createDisposableFixtures,
  expireIssuedChallenge,
  validateLiveVerifierEnvironment,
  verifyUserIntact,
} from './rlsVerifierHelpers.mjs';

// Valid 1x1 transparent PNG binary fixture
const VALID_PNG_BYTES = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64'
  )
);
// An opaque blue pixel makes successful overwrites observable in a subsequent read.
const UPDATED_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPj/HwADAgH/5ncLrgAAAABJRU5ErkJggg==',
  'base64'
);

const envCheck = validateLiveVerifierEnvironment();
if (envCheck.status === 'pending') {
  console.log(`[RLS Integration] PENDING — ${envCheck.message}`);
  console.log(
    '[RLS Integration] Live database authorization remains unverified until run against an isolated migrated Supabase test project.'
  );
  process.exit(envCheck.exitCode);
}

if (envCheck.status === 'abort') {
  console.error(`[RLS Integration] ${envCheck.message}`);
  if (envCheck.reason === 'missing_isolated_confirmation') {
    console.error(
      '[RLS Integration] Set ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST=true, SUPABASE_TEST_PROJECT_REF, and pass --confirm-isolated-test-project (or ALGOLENS_TEST_ENV=isolated).'
    );
  }
  process.exit(envCheck.exitCode);
}

const { supabaseUrl, anonKey, serviceRoleKey } = envCheck;

const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: (url, init) => fetch(url, { ...init, redirect: 'error' }) },
};
const admin = createClient(supabaseUrl, serviceRoleKey, options);
const anon = createClient(supabaseUrl, anonKey, options);

async function signInTestUser(email, password, expectedId) {
  const client = createClient(supabaseUrl, anonKey, options);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  assert.equal(error, null, `Sign-in failed for ${email}: ${error?.message}`);
  assert.ok(data?.session?.access_token, `Missing session access token for ${email}`);
  assert.equal(data.user.id, expectedId);
  return { client, accessToken: data.session.access_token };
}

async function callDeleteFunction(accessToken, body) {
  const headers = {
    'Content-Type': 'application/json',
    apikey: anonKey,
  };
  if (accessToken !== null && accessToken !== undefined) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const resp = await fetch(`${supabaseUrl}/functions/v1/delete-account`, {
    method: 'POST',
    redirect: 'error',
    headers,
    body: JSON.stringify(body),
  });
  let json = {};
  try {
    json = await resp.json();
  } catch {
    json = {};
  }
  return { status: resp.status, body: json };
}

const fixtures = createDisposableFixtures();
console.log(`[RLS Integration] Disposable run ID ${fixtures.runNonce}`);
const trackedUsers = new Map();
const trackedStoragePaths = new Set();

function trackUser(key, userId, email) {
  trackedUsers.set(key, {
    userId,
    email,
    deleted: false,
  });
}

function trackStoragePath(objectPath) {
  if (objectPath) trackedStoragePaths.add(objectPath);
}

let testFailure = null;
let allChecksPassed = false;

try {
  // 1. Create two disposable test users via Admin API with distinct random credentials
  const registrationMetadata = {
    eligibility_confirmed: true,
    eligibility_version: POLICY_VERSIONS[POLICY_TYPES.ELIGIBILITY_18_PLUS],
    terms_accepted: true,
    terms_version: POLICY_VERSIONS[POLICY_TYPES.TERMS],
    privacy_acknowledged: true,
    privacy_version: POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
  };

  const { data: createdA, error: errA } = await admin.auth.admin.createUser({
    email: fixtures.emailA,
    password: fixtures.passwordA,
    email_confirm: true,
    user_metadata: { display_name: 'RLS User A', ...registrationMetadata },
  });
  assert.equal(errA, null, `Failed creating User A: ${errA?.message}`);
  const userAId = createdA.user.id;
  trackUser('A', userAId, fixtures.emailA);

  const { data: createdB, error: errB } = await admin.auth.admin.createUser({
    email: fixtures.emailB,
    password: fixtures.passwordB,
    email_confirm: true,
    user_metadata: { display_name: 'RLS User B', ...registrationMetadata },
  });
  assert.equal(errB, null, `Failed creating User B: ${errB?.message}`);
  const userBId = createdB.user.id;
  trackUser('B', userBId, fixtures.emailB);

  const { client: clientA, accessToken: tokenA } = await signInTestUser(
    fixtures.emailA,
    fixtures.passwordA,
    userAId
  );
  const { client: clientA2, accessToken: tokenA2 } = await signInTestUser(
    fixtures.emailA,
    fixtures.passwordA,
    userAId
  );
  const { client: clientB, accessToken: tokenB } = await signInTestUser(fixtures.emailB, fixtures.passwordB, userBId);

  // 2. Anonymous SELECT, INSERT, UPDATE, and DELETE rejection using narrowly scoped, schema-valid fixtures
  const anonTableChecks = [
    {
      table: 'profiles',
      col: TABLE_OWNERSHIP_COLUMNS.profiles,
      selectQuery: () => anon.from('profiles').select('id').eq('id', userAId),
      insertQuery: () => anon.from('profiles').insert({ id: userAId, display_name: 'AnonForge' }),
      updateQuery: () =>
        anon.from('profiles').update({ display_name: 'AnonHijack' }).eq('id', userAId),
      deleteQuery: () => anon.from('profiles').delete().eq('id', userAId),
    },
    {
      table: 'user_preferences',
      col: TABLE_OWNERSHIP_COLUMNS.user_preferences,
      selectQuery: () => anon.from('user_preferences').select('user_id').eq('user_id', userAId),
      insertQuery: () =>
        anon.from('user_preferences').insert({ user_id: userAId, theme: 'light' }),
      updateQuery: () =>
        anon.from('user_preferences').update({ theme: 'light' }).eq('user_id', userAId),
      deleteQuery: () => anon.from('user_preferences').delete().eq('user_id', userAId),
    },
    {
      table: 'user_algorithm_progress',
      col: TABLE_OWNERSHIP_COLUMNS.user_algorithm_progress,
      selectQuery: () =>
        anon
          .from('user_algorithm_progress')
          .select('user_id')
          .eq('user_id', userAId)
          .eq('algorithm_id', 'bubble-sort'),
      insertQuery: () =>
        anon
          .from('user_algorithm_progress')
          .insert({ user_id: userAId, algorithm_id: 'bubble-sort', status: 'completed' }),
      updateQuery: () =>
        anon
          .from('user_algorithm_progress')
          .update({ status: 'planned' })
          .eq('user_id', userAId)
          .eq('algorithm_id', 'bubble-sort'),
      deleteQuery: () =>
        anon
          .from('user_algorithm_progress')
          .delete()
          .eq('user_id', userAId)
          .eq('algorithm_id', 'bubble-sort'),
    },
    {
      table: 'user_saved_algorithms',
      col: TABLE_OWNERSHIP_COLUMNS.user_saved_algorithms,
      selectQuery: () =>
        anon
          .from('user_saved_algorithms')
          .select('user_id')
          .eq('user_id', userAId)
          .eq('algorithm_id', 'dijkstra'),
      insertQuery: () =>
        anon.from('user_saved_algorithms').insert({ user_id: userAId, algorithm_id: 'dijkstra' }),
      updateQuery: () =>
        anon
          .from('user_saved_algorithms')
          .update({ deleted_at: new Date().toISOString() })
          .eq('user_id', userAId)
          .eq('algorithm_id', 'dijkstra'),
      deleteQuery: () =>
        anon
          .from('user_saved_algorithms')
          .delete()
          .eq('user_id', userAId)
          .eq('algorithm_id', 'dijkstra'),
    },
    {
      table: 'user_learning_activity',
      col: TABLE_OWNERSHIP_COLUMNS.user_learning_activity,
      selectQuery: () =>
        anon
          .from('user_learning_activity')
          .select('user_id')
          .eq('user_id', userAId)
          .eq('event_id', fixtures.anonProbeEventId),
      insertQuery: () =>
        anon.from('user_learning_activity').insert({
          user_id: userAId,
          event_id: fixtures.anonProbeEventId,
          activity_type: 'workspace_visit',
        }),
      updateQuery: () =>
        anon
          .from('user_learning_activity')
          .update({ activity_type: 'bookmark' })
          .eq('user_id', userAId)
          .eq('event_id', fixtures.anonProbeEventId),
      deleteQuery: () =>
        anon
          .from('user_learning_activity')
          .delete()
          .eq('user_id', userAId)
          .eq('event_id', fixtures.anonProbeEventId),
    },
    {
      table: 'user_policy_acceptances',
      col: TABLE_OWNERSHIP_COLUMNS.user_policy_acceptances,
      selectQuery: () =>
        anon.from('user_policy_acceptances').select('id').eq('user_id', userAId),
      insertQuery: () =>
        anon.from('user_policy_acceptances').insert({
          user_id: userAId,
          policy_type: POLICY_TYPES.TERMS,
          policy_version: POLICY_VERSIONS[POLICY_TYPES.TERMS],
          source: POLICY_ACCEPTANCE_SOURCES.SIGNUP,
        }),
      updateQuery: () =>
        anon
          .from('user_policy_acceptances')
          .update({ policy_version: 'forged-version' })
          .eq('user_id', userAId),
      deleteQuery: () =>
        anon.from('user_policy_acceptances').delete().eq('user_id', userAId),
    },
    {
      table: 'account_deletion_challenges',
      col: TABLE_OWNERSHIP_COLUMNS.account_deletion_challenges,
      selectQuery: () =>
        anon.from('account_deletion_challenges').select('id').eq('user_id', userAId),
      insertQuery: () =>
        anon.from('account_deletion_challenges').insert({
          user_id: userAId,
          session_id: fixtures.anonProbeSessionId,
          token_hash: fixtures.anonProbeTokenHash,
          expires_at: new Date(Date.now() + 60_000).toISOString(),
        }),
      updateQuery: () =>
        anon
          .from('account_deletion_challenges')
          .update({ consumed_at: new Date().toISOString() })
          .eq('user_id', userAId)
          .eq('session_id', fixtures.anonProbeSessionId),
      deleteQuery: () =>
        anon
          .from('account_deletion_challenges')
          .delete()
          .eq('user_id', userAId)
          .eq('session_id', fixtures.anonProbeSessionId),
    },
  ];

  for (const check of anonTableChecks) {
    assert.ok(check.col, `Missing ownership column definition for ${check.table}`);
    assertAuthOrRlsRejection(await check.selectQuery(), `Anon SELECT ${check.table}`);
    assertAuthOrRlsRejection(await check.insertQuery(), `Anon INSERT ${check.table}`);
    assertAuthOrRlsRejection(await check.updateQuery(), `Anon UPDATE ${check.table}`);
    assertAuthOrRlsRejection(await check.deleteQuery(), `Anon DELETE ${check.table}`);
  }

  // Authenticated users must also be denied all direct access to account_deletion_challenges
  assertAuthOrRlsRejection(
    await clientA.from('account_deletion_challenges').select('id').eq('user_id', userAId),
    'Auth SELECT account_deletion_challenges'
  );
  assertAuthOrRlsRejection(
    await clientA.from('account_deletion_challenges').insert({
      user_id: userAId,
      session_id: fixtures.anonProbeSessionId,
      token_hash: fixtures.anonProbeTokenHash,
      expires_at: new Date(Date.now() + 60_000).toISOString(),
    }),
    'Auth INSERT account_deletion_challenges'
  );
  assertAuthOrRlsRejection(
    await clientA
      .from('account_deletion_challenges')
      .update({ consumed_at: new Date().toISOString() })
      .eq('user_id', userAId),
    'Auth UPDATE account_deletion_challenges'
  );
  assertAuthOrRlsRejection(
    await clientA
      .from('account_deletion_challenges')
      .delete()
      .eq('user_id', userAId)
      .eq('session_id', fixtures.anonProbeSessionId),
    'Auth DELETE account_deletion_challenges'
  );

  // 2b. Authoritative user_policy_acceptances RLS, RPC validation, forged timestamp/version & cross-account checks
  const policyStatusA = await clientA.rpc('algolens_get_policy_acceptance_status');
  assert.equal(policyStatusA.error, null, policyStatusA.error?.message);
  assert.equal(policyStatusA.data?.satisfied, true);
  assert.equal(policyStatusA.data?.acceptances?.length, 3);

  assertRlsFilteredEmpty(
    await clientB.from('user_policy_acceptances').select('id').eq('user_id', userAId),
    'Cross-account SELECT user_policy_acceptances'
  );
  assertAuthOrRlsRejection(
    await clientA.from('user_policy_acceptances').insert({
      user_id: userAId,
      policy_type: POLICY_TYPES.TERMS,
      policy_version: 'forged',
      accepted_at: '2020-01-01T00:00:00Z',
      source: POLICY_ACCEPTANCE_SOURCES.SIGNUP,
    }),
    'Direct Auth INSERT user_policy_acceptances'
  );
  assertAuthOrRlsRejection(
    await clientA
      .from('user_policy_acceptances')
      .update({ accepted_at: '2020-01-01T00:00:00Z' })
      .eq('user_id', userAId),
    'Direct Auth UPDATE user_policy_acceptances'
  );
  assertAuthOrRlsRejection(
    await clientA.from('user_policy_acceptances').delete().eq('user_id', userAId),
    'Direct Auth DELETE user_policy_acceptances'
  );
  const outdatedRpcRes = await clientA.rpc('algolens_record_policy_acceptances', {
    p_terms_accepted: true,
    p_terms_version: POLICY_VERSIONS[POLICY_TYPES.TERMS],
    p_privacy_acknowledged: true,
    p_privacy_version: POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
    p_eligibility_confirmed: true,
    p_eligibility_version: 'outdated-version',
  });
  assert.ok(outdatedRpcRes.error, 'Outdated policy version RPC must be rejected');

  const idempotentRpcRes = await clientA.rpc('algolens_record_policy_acceptances', {
    p_terms_accepted: true,
    p_terms_version: POLICY_VERSIONS[POLICY_TYPES.TERMS],
    p_privacy_acknowledged: true,
    p_privacy_version: POLICY_VERSIONS[POLICY_TYPES.PRIVACY],
    p_eligibility_confirmed: true,
    p_eligibility_version: POLICY_VERSIONS[POLICY_TYPES.ELIGIBILITY_18_PLUS],
  });
  assert.equal(idempotentRpcRes.error, null, idempotentRpcRes.error?.message);
  assert.equal(idempotentRpcRes.data?.acceptances?.length, 3);
  assert.ok(
    idempotentRpcRes.data.acceptances.every((a) => a.source === POLICY_ACCEPTANCE_SOURCES.SIGNUP),
    'Idempotent RPC call must preserve server-recorded signup source'
  );

  // 3. Authorized SELECT, INSERT, UPDATE, DELETE + Cross-Account + Forged Ownership on ALL 5 tables

  // 3a. profiles
  const profASelect = await clientA
    .from('profiles')
    .select('id, display_name')
    .eq('id', userAId)
    .single();
  assert.equal(profASelect.error, null, profASelect.error?.message);
  assert.equal(profASelect.data.display_name, 'RLS User A');

  const profAUpd = await clientA
    .from('profiles')
    .update({ display_name: 'RLS User A Updated' })
    .eq('id', userAId)
    .select('display_name')
    .single();
  assert.equal(profAUpd.error, null, profAUpd.error?.message);
  assert.equal(profAUpd.data.display_name, 'RLS User A Updated');

  assertAuthOrRlsRejection(
    await clientA.from('profiles').insert({ id: userBId, display_name: 'Forged' }),
    'Forged INSERT profiles'
  );
  assertAuthOrRlsRejection(
    await clientA.from('profiles').update({ id: userBId }).eq('id', userAId),
    'Ownership reassignment UPDATE profiles'
  );
  assertRlsFilteredEmpty(
    await clientB.from('profiles').select('id, display_name').eq('id', userAId),
    'Cross-account SELECT profiles'
  );
  assertRlsFilteredEmpty(
    await clientB.from('profiles').update({ display_name: 'Hijacked' }).eq('id', userAId).select(),
    'Cross-account UPDATE profiles'
  );
  assertRlsFilteredEmpty(
    await clientB.from('profiles').delete().eq('id', userAId).select(),
    'Cross-account DELETE profiles'
  );

  const posProfA = await clientA.from('profiles').select('display_name').eq('id', userAId).single();
  assert.equal(posProfA.error, null, posProfA.error?.message);
  assert.equal(posProfA.data.display_name, 'RLS User A Updated');

  const profADel = await clientA.from('profiles').delete().eq('id', userAId).select('id');
  assert.equal(profADel.error, null, profADel.error?.message);
  assert.equal(profADel.data.length, 1);

  const profAReIns = await clientA
    .from('profiles')
    .insert({ id: userAId, display_name: 'RLS User A' });
  assert.equal(profAReIns.error, null, profAReIns.error?.message);

  // 3b. user_preferences
  const prefAIns = await clientA
    .from('user_preferences')
    .insert({ user_id: userAId, theme: 'dark' });
  assert.equal(prefAIns.error, null, prefAIns.error?.message);

  const prefAUpd = await clientA
    .from('user_preferences')
    .update({ theme: 'light' })
    .eq('user_id', userAId)
    .select('theme')
    .single();
  assert.equal(prefAUpd.error, null, prefAUpd.error?.message);
  assert.equal(prefAUpd.data.theme, 'light');

  assertAuthOrRlsRejection(
    await clientA.from('user_preferences').insert({ user_id: userBId, theme: 'light' }),
    'Forged INSERT user_preferences'
  );
  assertAuthOrRlsRejection(
    await clientA.from('user_preferences').update({ user_id: userBId }).eq('user_id', userAId),
    'Ownership reassignment UPDATE user_preferences'
  );
  assertRlsFilteredEmpty(
    await clientB.from('user_preferences').select('user_id').eq('user_id', userAId),
    'Cross-account SELECT user_preferences'
  );
  assertRlsFilteredEmpty(
    await clientB.from('user_preferences').update({ theme: 'dark' }).eq('user_id', userAId).select(),
    'Cross-account UPDATE user_preferences'
  );
  assertRlsFilteredEmpty(
    await clientB.from('user_preferences').delete().eq('user_id', userAId).select(),
    'Cross-account DELETE user_preferences'
  );

  const posPrefA = await clientA
    .from('user_preferences')
    .select('theme')
    .eq('user_id', userAId)
    .single();
  assert.equal(posPrefA.error, null, posPrefA.error?.message);
  assert.equal(posPrefA.data.theme, 'light');

  const prefADel = await clientA
    .from('user_preferences')
    .delete()
    .eq('user_id', userAId)
    .select('user_id');
  assert.equal(prefADel.error, null, prefADel.error?.message);
  assert.equal(prefADel.data.length, 1);

  assert.equal(
    (await clientA.from('user_preferences').insert({ user_id: userAId, theme: 'light' })).error,
    null
  );
  assert.equal(
    (await clientB.from('user_preferences').insert({ user_id: userBId, theme: 'dark' })).error,
    null
  );

  // 3c. user_algorithm_progress
  const progAIns = await clientA
    .from('user_algorithm_progress')
    .insert({ user_id: userAId, algorithm_id: 'bubble-sort', status: 'in_progress' });
  assert.equal(progAIns.error, null, progAIns.error?.message);

  const progAUpd = await clientA
    .from('user_algorithm_progress')
    .update({ status: 'completed' })
    .eq('user_id', userAId)
    .eq('algorithm_id', 'bubble-sort')
    .select('status')
    .single();
  assert.equal(progAUpd.error, null, progAUpd.error?.message);
  assert.equal(progAUpd.data.status, 'completed');

  assertAuthOrRlsRejection(
    await clientA
      .from('user_algorithm_progress')
      .insert({ user_id: userBId, algorithm_id: 'merge-sort', status: 'completed' }),
    'Forged INSERT user_algorithm_progress'
  );
  assertAuthOrRlsRejection(
    await clientA
      .from('user_algorithm_progress')
      .update({ user_id: userBId })
      .eq('user_id', userAId)
      .eq('algorithm_id', 'bubble-sort'),
    'Ownership reassignment UPDATE user_algorithm_progress'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_algorithm_progress')
      .select('id')
      .eq('user_id', userAId)
      .eq('algorithm_id', 'bubble-sort'),
    'Cross-account SELECT user_algorithm_progress'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_algorithm_progress')
      .update({ status: 'planned' })
      .eq('user_id', userAId)
      .eq('algorithm_id', 'bubble-sort')
      .select(),
    'Cross-account UPDATE user_algorithm_progress'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_algorithm_progress')
      .delete()
      .eq('user_id', userAId)
      .eq('algorithm_id', 'bubble-sort')
      .select(),
    'Cross-account DELETE user_algorithm_progress'
  );

  const posProgA = await clientA
    .from('user_algorithm_progress')
    .select('status')
    .eq('user_id', userAId)
    .eq('algorithm_id', 'bubble-sort')
    .single();
  assert.equal(posProgA.error, null, posProgA.error?.message);
  assert.equal(posProgA.data.status, 'completed');

  const progADel = await clientA
    .from('user_algorithm_progress')
    .delete()
    .eq('user_id', userAId)
    .eq('algorithm_id', 'bubble-sort')
    .select('id');
  assert.equal(progADel.error, null, progADel.error?.message);
  assert.equal(progADel.data.length, 1);

  assert.equal(
    (
      await clientA
        .from('user_algorithm_progress')
        .insert({ user_id: userAId, algorithm_id: 'bubble-sort', status: 'completed' })
    ).error,
    null
  );
  assert.equal(
    (
      await clientB
        .from('user_algorithm_progress')
        .insert({ user_id: userBId, algorithm_id: 'dijkstra', status: 'completed' })
    ).error,
    null
  );

  // 3d. user_saved_algorithms
  const savedAIns = await clientA
    .from('user_saved_algorithms')
    .insert({ user_id: userAId, algorithm_id: 'dijkstra' });
  assert.equal(savedAIns.error, null, savedAIns.error?.message);

  const tsIso = new Date().toISOString();
  const savedAUpd = await clientA
    .from('user_saved_algorithms')
    .update({ deleted_at: tsIso })
    .eq('user_id', userAId)
    .eq('algorithm_id', 'dijkstra')
    .select('deleted_at')
    .single();
  assert.equal(savedAUpd.error, null, savedAUpd.error?.message);
  assert.notEqual(savedAUpd.data.deleted_at, null);

  assertAuthOrRlsRejection(
    await clientA
      .from('user_saved_algorithms')
      .insert({ user_id: userBId, algorithm_id: 'dijkstra' }),
    'Forged INSERT user_saved_algorithms'
  );
  assertAuthOrRlsRejection(
    await clientA
      .from('user_saved_algorithms')
      .update({ user_id: userBId })
      .eq('user_id', userAId)
      .eq('algorithm_id', 'dijkstra'),
    'Ownership reassignment UPDATE user_saved_algorithms'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_saved_algorithms')
      .select('id')
      .eq('user_id', userAId)
      .eq('algorithm_id', 'dijkstra'),
    'Cross-account SELECT user_saved_algorithms'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_saved_algorithms')
      .update({ deleted_at: null })
      .eq('user_id', userAId)
      .eq('algorithm_id', 'dijkstra')
      .select(),
    'Cross-account UPDATE user_saved_algorithms'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_saved_algorithms')
      .delete()
      .eq('user_id', userAId)
      .eq('algorithm_id', 'dijkstra')
      .select(),
    'Cross-account DELETE user_saved_algorithms'
  );

  const savedADel = await clientA
    .from('user_saved_algorithms')
    .delete()
    .eq('user_id', userAId)
    .eq('algorithm_id', 'dijkstra')
    .select('id');
  assert.equal(savedADel.error, null, savedADel.error?.message);
  assert.equal(savedADel.data.length, 1);

  assert.equal(
    (
      await clientA
        .from('user_saved_algorithms')
        .insert({ user_id: userAId, algorithm_id: 'dijkstra' })
    ).error,
    null
  );
  assert.equal(
    (
      await clientB
        .from('user_saved_algorithms')
        .insert({ user_id: userBId, algorithm_id: 'merge-sort' })
    ).error,
    null
  );

  // 3e. user_learning_activity
  const actAIns = await clientA.from('user_learning_activity').insert({
    user_id: userAId,
    event_id: fixtures.eventIdA,
    algorithm_id: 'bubble-sort',
    activity_type: 'workspace_visit',
  });
  assert.equal(actAIns.error, null, actAIns.error?.message);

  const actAUpd = await clientA
    .from('user_learning_activity')
    .update({ activity_type: 'algorithm_run' })
    .eq('user_id', userAId)
    .eq('event_id', fixtures.eventIdA)
    .select('activity_type')
    .single();
  assert.equal(actAUpd.error, null, actAUpd.error?.message);
  assert.equal(actAUpd.data.activity_type, 'algorithm_run');

  assertAuthOrRlsRejection(
    await clientA.from('user_learning_activity').insert({
      user_id: userBId,
      event_id: `evt-forge-${fixtures.runNonce}`,
      activity_type: 'workspace_visit',
    }),
    'Forged INSERT user_learning_activity'
  );
  assertAuthOrRlsRejection(
    await clientA
      .from('user_learning_activity')
      .update({ user_id: userBId })
      .eq('user_id', userAId)
      .eq('event_id', fixtures.eventIdA),
    'Ownership reassignment UPDATE user_learning_activity'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_learning_activity')
      .select('id')
      .eq('user_id', userAId)
      .eq('event_id', fixtures.eventIdA),
    'Cross-account SELECT user_learning_activity'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_learning_activity')
      .update({ activity_type: 'bookmark' })
      .eq('user_id', userAId)
      .eq('event_id', fixtures.eventIdA)
      .select(),
    'Cross-account UPDATE user_learning_activity'
  );
  assertRlsFilteredEmpty(
    await clientB
      .from('user_learning_activity')
      .delete()
      .eq('user_id', userAId)
      .eq('event_id', fixtures.eventIdA)
      .select(),
    'Cross-account DELETE user_learning_activity'
  );

  const posActA = await clientA
    .from('user_learning_activity')
    .select('activity_type')
    .eq('user_id', userAId)
    .eq('event_id', fixtures.eventIdA)
    .single();
  assert.equal(posActA.error, null, posActA.error?.message);
  assert.equal(posActA.data.activity_type, 'algorithm_run');

  const actADel = await clientA
    .from('user_learning_activity')
    .delete()
    .eq('user_id', userAId)
    .eq('event_id', fixtures.eventIdA)
    .select('id');
  assert.equal(actADel.error, null, actADel.error?.message);
  assert.equal(actADel.data.length, 1);

  assert.equal(
    (
      await clientA.from('user_learning_activity').insert({
        user_id: userAId,
        event_id: fixtures.eventIdA,
        algorithm_id: 'bubble-sort',
        activity_type: 'workspace_visit',
      })
    ).error,
    null
  );
  assert.equal(
    (
      await clientB.from('user_learning_activity').insert({
        user_id: userBId,
        event_id: fixtures.eventIdB,
        algorithm_id: 'dijkstra',
        activity_type: 'workspace_visit',
      })
    ).error,
    null
  );

  // 4. Private Storage (`avatars`) CRUD & Isolation using valid 1x1 PNG fixture
  const avatarA = `${userAId}/rls-${fixtures.runNonce}.png`;
  const avatarANested = `${userAId}/nested/extra-${fixtures.runNonce}.png`;
  const avatarATemp = `${userAId}/temp-${fixtures.runNonce}.png`;
  const avatarB = `${userBId}/keep-${fixtures.runNonce}.png`;
  const hijackPathBtoA = `${userAId}/hijack-${fixtures.runNonce}.png`;
  const anonUploadPathA = `${userAId}/anon-hijack-${fixtures.runNonce}.png`;

  for (const path of [
    avatarA,
    avatarANested,
    avatarATemp,
    avatarB,
    hijackPathBtoA,
    anonUploadPathA,
  ]) {
    trackStoragePath(path);
  }

  assert.equal(
    (
      await clientA.storage
        .from('avatars')
        .upload(avatarA, VALID_PNG_BYTES, { contentType: 'image/png', upsert: true })
    ).error,
    null
  );
  assert.equal(
    (
      await clientA.storage
        .from('avatars')
        .upload(avatarANested, VALID_PNG_BYTES, { contentType: 'image/png', upsert: true })
    ).error,
    null
  );
  assert.equal(
    (
      await clientA.storage
        .from('avatars')
        .upload(avatarATemp, VALID_PNG_BYTES, { contentType: 'image/png', upsert: true })
    ).error,
    null
  );
  assert.equal(
    (
      await clientB.storage
        .from('avatars')
        .upload(avatarB, VALID_PNG_BYTES, { contentType: 'image/png', upsert: true })
    ).error,
    null
  );

  // Authorized download & remove by User A
  const dlA = await clientA.storage.from('avatars').download(avatarA);
  assert.equal(dlA.error, null, `User A authorized avatar download failed: ${dlA.error?.message}`);
  const dlBytes = new Uint8Array(await dlA.data.arrayBuffer());
  assert.equal(Buffer.compare(Buffer.from(dlBytes), Buffer.from(VALID_PNG_BYTES)), 0);

  const ownerList = await clientA.storage.from('avatars').list(userAId);
  assert.equal(ownerList.error, null);
  assert.ok(ownerList.data.some(item => item.name === avatarA.split('/').pop()));
  const ownUpdate = await clientA.storage.from('avatars')
    .update(avatarATemp, UPDATED_PNG_BYTES, { contentType: 'image/png' });
  assert.equal(ownUpdate.error, null);
  const updatedAvatar = await clientA.storage.from('avatars').download(avatarATemp);
  assert.equal(updatedAvatar.error, null);
  assert.deepEqual(Buffer.from(await updatedAvatar.data.arrayBuffer()), UPDATED_PNG_BYTES);

  const rmTemp = await clientA.storage.from('avatars').remove([avatarATemp]);
  assert.equal(rmTemp.error, null, `User A authorized avatar remove failed: ${rmTemp.error?.message}`);

  assertStorageObjectAbsent({
    downloadResult: await admin.storage.from('avatars').download(avatarATemp),
    listResult: await admin.storage.from('avatars').list(userAId),
    objectPath: avatarATemp,
    label: 'Owner avatar removal',
  });

  // Anonymous & cross-account storage rejections (accounting for legitimate empty responses on list/remove)
  assertStorageRejected(
    await anon.storage.from('avatars').download(avatarA),
    'Anon storage download', { knownObject: true }
  );
  assertStorageRejected(
    await anon.storage
      .from('avatars')
      .upload(anonUploadPathA, VALID_PNG_BYTES, { contentType: 'image/png' }),
    'Anon storage upload'
  );
  assertStorageDeniedOrEmpty(
    await anon.storage.from('avatars').list(userAId),
    'Anon storage list'
  );
  assertStorageRejected(
    await clientB.storage
      .from('avatars')
      .upload(hijackPathBtoA, VALID_PNG_BYTES, { contentType: 'image/png' }),
    'User B upload into User A folder'
  );
  assertStorageRejected(
    await clientB.storage.from('avatars').download(avatarA),
    'User B download User A avatar', { knownObject: true }
  );
  assertStorageRejected(
    await clientB.storage
      .from('avatars')
      .update(avatarA, UPDATED_PNG_BYTES, { contentType: 'image/png' }),
    'User B overwrite User A avatar', { knownObject: true }
  );
  assertStorageDeniedOrEmpty(
    await clientB.storage.from('avatars').list(userAId),
    'User B list User A folder'
  );
  assertStorageDeniedOrEmpty(
    await clientB.storage.from('avatars').remove([avatarA]),
    'User B remove User A avatar'
  );

  // Positive control: User A's avatar still exists intact with identical bytes
  const posDlA = await clientA.storage.from('avatars').download(avatarA);
  assert.equal(posDlA.error, null, `Positive control download failed: ${posDlA.error?.message}`);
  const posBytesA = new Uint8Array(await posDlA.data.arrayBuffer());
  assert.equal(Buffer.compare(Buffer.from(posBytesA), Buffer.from(VALID_PNG_BYTES)), 0);

  // 5. Account Deletion Edge Function Security & Completeness
  // 5a. Missing authorization -> 401
  assert.equal(
    (await callDeleteFunction(null, { action: 'issue_challenge', confirm: 'DELETE_MY_ACCOUNT' }))
      .status,
    401
  );
  // 5b. Invalid authorization -> 401
  assert.equal(
    (
      await callDeleteFunction('invalid.jwt.token', {
        action: 'issue_challenge',
        confirm: 'DELETE_MY_ACCOUNT',
      })
    ).status,
    401
  );
  // 5c. Invalid confirmation -> 400
  assert.equal(
    (await callDeleteFunction(tokenA, { action: 'issue_challenge', confirm: 'WRONG' })).status,
    400
  );
  // 5d. Missing/invalid deletion challenge -> 403
  assert.equal(
    (
      await callDeleteFunction(tokenA, {
        action: 'confirm_delete',
        confirm: 'DELETE_MY_ACCOUNT',
      })
    ).status,
    403
  );

  // 5e. Cross-session challenge rejection -> 403
  const issuedCrossSess = await callDeleteFunction(tokenA, {
    action: 'issue_challenge',
    confirm: 'DELETE_MY_ACCOUNT',
  });
  assert.equal(issuedCrossSess.status, 200);
  assert.ok(issuedCrossSess.body.challengeToken);

  const crossSessResp = await callDeleteFunction(tokenA2, {
    action: 'confirm_delete',
    confirm: 'DELETE_MY_ACCOUNT',
    challengeToken: issuedCrossSess.body.challengeToken,
  });
  assert.equal(crossSessResp.status, 403);
  assert.equal(crossSessResp.body.code, 'invalid_challenge');
  const crossAccountResp = await callDeleteFunction(tokenB, {
    action: 'confirm_delete',
    confirm: 'DELETE_MY_ACCOUNT',
    challengeToken: issuedCrossSess.body.challengeToken,
  });
  assert.equal(crossAccountResp.status, 403);
  assert.equal(crossAccountResp.body.code, 'invalid_challenge');

  // 5f. Expired deletion authorization (scoped strictly to User A) -> 403
  await expireIssuedChallenge(admin, userAId, issuedCrossSess.body.challengeToken);

  const expiredDelResp = await callDeleteFunction(tokenA, {
    action: 'confirm_delete',
    confirm: 'DELETE_MY_ACCOUNT',
    challengeToken: issuedCrossSess.body.challengeToken,
  });
  assert.equal(expiredDelResp.status, 403);
  assert.equal(expiredDelResp.body.code, 'challenge_expired');

  // 5g. Signed-out session token rejection (session revocation check)
  const { error: signOutA2Err } = await clientA2.auth.signOut({ scope: 'local' });
  assert.equal(signOutA2Err, null, `Failed signing out secondary session: ${signOutA2Err?.message}`);
  const revokedSessResp = await callDeleteFunction(tokenA2, {
    action: 'issue_challenge',
    confirm: 'DELETE_MY_ACCOUNT',
  });
  assert.equal(revokedSessResp.status, 401);

  // 5h. Concurrent valid deletion race + arbitrary userId disregard (User B must remain untouched)
  const superseded = await callDeleteFunction(tokenA, {
    action: 'issue_challenge',
    confirm: 'DELETE_MY_ACCOUNT',
  });
  assert.equal(superseded.status, 200);
  assert.match(superseded.body.challengeToken, /^[0-9a-f]{64}$/);
  const issuedValid = await callDeleteFunction(tokenA, {
    action: 'issue_challenge',
    confirm: 'DELETE_MY_ACCOUNT',
  });
  assert.equal(issuedValid.status, 200);
  assert.match(issuedValid.body.challengeToken, /^[0-9a-f]{64}$/);
  const replay = await callDeleteFunction(tokenA, {
    action: 'confirm_delete',
    confirm: 'DELETE_MY_ACCOUNT',
    challengeToken: superseded.body.challengeToken,
  });
  assert.equal(replay.status, 403);
  assert.equal(replay.body.code, 'invalid_challenge');

  for (const [table, col] of Object.entries(TABLE_OWNERSHIP_COLUMNS)) {
    const baseline = await admin.from(table).select(col).eq(col, userAId).limit(1).single();
    assert.equal(baseline.error, null, `Missing pre-deletion fixture in ${table}`);
    assert.equal(baseline.data[col], userAId);
  }

  const [delAttempt1, delAttempt2] = await Promise.all([
    callDeleteFunction(tokenA, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issuedValid.body.challengeToken,
      userId: userBId,
      targetUserId: userBId,
    }),
    callDeleteFunction(tokenA, {
      action: 'confirm_delete',
      confirm: 'DELETE_MY_ACCOUNT',
      challengeToken: issuedValid.body.challengeToken,
      userId: userBId,
      targetUserId: userBId,
    }),
  ]);

  const statuses = [delAttempt1.status, delAttempt2.status].sort((a, b) => a - b);
  assert.equal(statuses[0], 200, `Expected exactly one 200 deletion, got ${statuses.join(', ')}`);
  assert.ok(
    [401, 403, 409].includes(statuses[1]),
    `Expected second concurrent request to be rejected (401/403/409), got ${statuses[1]}`
  );
  const rejected = delAttempt1.status === 200 ? delAttempt2 : delAttempt1;
  if (rejected.status === 403) assert.equal(rejected.body.code, 'invalid_challenge');
  if (rejected.status === 409) assert.equal(rejected.body.code, 'deletion_in_progress');
  const okBody = delAttempt1.status === 200 ? delAttempt1.body : delAttempt2.body;
  assert.equal(okBody.deleted, true);

  // 5i. Post-deletion tokenA rejection (session no longer valid)
  const postDelTokenResp = await callDeleteFunction(tokenA, {
    action: 'issue_challenge',
    confirm: 'DELETE_MY_ACCOUNT',
  });
  assert.equal(postDelTokenResp.status, 401);

  // 5j. Independently verify User A, all 6 tables, and all storage objects are absent (without false positives)
  assertUserDeleted(await admin.auth.admin.getUserById(userAId), userAId, 'User A post-delete');

  for (const [table, col] of Object.entries(TABLE_OWNERSHIP_COLUMNS)) {
    assertRlsFilteredEmpty(await admin.from(table).select(col).eq(col, userAId),
      `Post-delete rows in ${table}`);
  }

  const rootListA = await admin.storage.from('avatars').list(userAId, { limit: 100 });
  const nestedListA = await admin.storage.from('avatars').list(`${userAId}/nested`, { limit: 100 });
  assertRlsFilteredEmpty(rootListA, 'Post-deletion root avatar prefix');
  assertRlsFilteredEmpty(nestedListA, 'Post-deletion nested avatar prefix');
  assertStorageObjectAbsent({
    downloadResult: await admin.storage.from('avatars').download(avatarA),
    listResult: rootListA,
    objectPath: avatarA,
    label: 'User A primary avatar',
  });
  assertStorageObjectAbsent({
    downloadResult: await admin.storage.from('avatars').download(avatarANested),
    listResult: nestedListA,
    objectPath: avatarANested,
    label: 'User A nested avatar',
  });

  trackedUsers.get('A').deleted = true;

  // 5k. Verify User B's auth record, profile, preferences, progress, bookmarks, activity, and avatar bytes remain 100% intact
  await verifyUserIntact({
    admin,
    userId: userBId,
    expected: {
      displayName: 'RLS User B',
      theme: 'dark',
      progress: [{ algorithm_id: 'dijkstra', status: 'completed' }],
      saved: [{ algorithm_id: 'merge-sort', deleted_at: null }],
      activity: [
        {
          event_id: fixtures.eventIdB,
          algorithm_id: 'dijkstra',
          activity_type: 'workspace_visit',
        },
      ],
      avatarPath: avatarB,
    },
    validPngBytes: VALID_PNG_BYTES,
  });

  allChecksPassed = true;
} catch (err) {
  testFailure = err;
} finally {
  const cleanupErrors = [];

  // Clean up all tracked storage paths (including any unexpected unauthorized uploads)
  const pathsToRemove = Array.from(trackedStoragePaths);
  if (pathsToRemove.length > 0) {
    try {
      const { error } = await admin.storage.from('avatars').remove(pathsToRemove);
      assert.equal(error, null);
    } catch {
      cleanupErrors.push('Storage removal failed for tracked paths');
    }
  }

  // Delete any remaining tracked disposable users
  for (const [label, entry] of trackedUsers.entries()) {
    if (!entry.deleted && entry.userId) {
      try {
        const { error } = await admin.auth.admin.deleteUser(entry.userId);
        assert.equal(error, null);
        entry.deleted = true;
      } catch {
        cleanupErrors.push(`Delete User ${label} (${entry.userId}) failed`);
      }
    }
  }

  // Independently verify cleanup completion for every tracked user and storage prefix
  for (const [label, entry] of trackedUsers.entries()) {
    if (!entry.userId) continue;
    try {
      assertUserDeleted(
        await admin.auth.admin.getUserById(entry.userId),
        entry.userId,
        `Cleanup verify User ${label}`
      );
      for (const [table, col] of Object.entries(TABLE_OWNERSHIP_COLUMNS)) {
        assertRlsFilteredEmpty(await admin.from(table).select(col).eq(col, entry.userId),
          `Cleanup rows in ${table}`);
      }
      const rootPrefixList = await admin.storage.from('avatars').list(entry.userId, { limit: 100 });
      assertRlsFilteredEmpty(rootPrefixList, `Cleanup storage prefix for ${label}`);
    } catch {
      cleanupErrors.push(`Cleanup verification failed for User ${label} (${entry.userId})`);
    }
  }

  if (cleanupErrors.length > 0) {
    console.error('[RLS Integration] INCOMPLETE CLEANUP DETECTED:');
    for (const msg of cleanupErrors) {
      console.error(`  - ${msg}`);
    }
    process.exitCode = 1;
  } else if (allChecksPassed && !testFailure) {
    console.log(
      '[RLS Integration] PASS — All 6 tables (anon + auth CRUD/RLS), storage isolation, concurrent/cross-session/expired challenge enforcement, User A deletion, User B preservation, and independent cleanup verified live.'
    );
  }

  if (testFailure) {
    // Library error bodies and assertion diffs may contain credentials. Log only the call site.
    const line = /verify-supabase-rls\.mjs:(\d+):\d+\)?$/m.exec(testFailure.stack)?.[1];
    console.error(`[RLS Integration] FAIL - verify-supabase-rls.mjs line ${line || 'unknown'}`);
    process.exitCode = 1;
  }
}
