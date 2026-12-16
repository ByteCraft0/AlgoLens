// Runtime-agnostic HTTP request handler for the `delete-account` Edge Function.
// Separated from Deno runtime entrypoint so unit/concurrency regression tests can
// execute the exact handler logic deterministically with local mocks.

import {
  DELETION_CHALLENGE_TTL_MS,
  MAX_CHALLENGE_RECOVERY_ATTEMPTS,
  MAX_CHALLENGES_PER_USER_WINDOW,
  generateChallengeTokenHex,
  isValidChallengeTokenFormat,
  parseAllowedOrigins,
  removeAllUserAvatars,
  resolveCorsHeaders,
  sha256Hex,
  verifySessionRecentAuth,
  type StorageBucketApi,
} from './security.ts';

const DELETION_LOCK_LEASE_MS = 60_000;

export interface DeleteAccountUserClient {
  auth: {
    getUser(jwt?: string): Promise<{
      data: { user: { id: string; banned_until?: string | null } | null };
      error: { message?: string } | null;
    }>;
  };
}

export interface DeleteAccountAdminClient {
  auth: {
    admin: {
      deleteUser(userId: string): Promise<{ data?: unknown; error: { message?: string } | null }>;
    };
  };
  storage: {
    from(bucket: string): StorageBucketApi;
  };
  rpc(
    fn: string,
    params?: Record<string, unknown>
  ): Promise<{ data: unknown; error: { message?: string } | null }>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from(table: string): any;
}

export interface DeleteAccountHandlerDeps {
  getEnv(name: string): string | undefined;
  createUserClient(supabaseUrl: string, anonKey: string, authHeader: string): DeleteAccountUserClient;
  createAdminClient(supabaseUrl: string, serviceRoleKey: string): DeleteAccountAdminClient;
  nowMs?: () => number;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

export function createDeleteAccountHandler(deps: DeleteAccountHandlerDeps) {
  const getNowMs = deps.nowMs || (() => Date.now());

  return async function handleDeleteAccountRequest(req: Request): Promise<Response> {
    const allowedOrigins = parseAllowedOrigins(deps.getEnv('ALLOWED_ORIGINS'));
    const requestOrigin = req.headers.get('Origin');
    const { headers: corsHeaders, originAllowed } = resolveCorsHeaders(
      requestOrigin,
      allowedOrigins
    );

    if (req.method === 'OPTIONS') {
      if (!originAllowed) {
        return jsonResponse({ error: 'Origin not allowed.' }, 403, corsHeaders);
      }
      return new Response('ok', { headers: corsHeaders });
    }

    if (req.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
    }

    if (!originAllowed) {
      return jsonResponse({ error: 'Origin not allowed.' }, 403, corsHeaders);
    }

    const supabaseUrl = deps.getEnv('SUPABASE_URL');
    const anonKey = deps.getEnv('SUPABASE_ANON_KEY');
    const serviceRoleKey = deps.getEnv('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse(
        { error: 'Account deletion service is not configured.' },
        503,
        corsHeaders
      );
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !/^Bearer\s+\S+/i.test(authHeader)) {
      return jsonResponse({ error: 'Authentication required.' }, 401, corsHeaders);
    }
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();

    let payload: { action?: string; confirm?: string; challengeToken?: string } = {};
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ error: 'Invalid request body.' }, 400, corsHeaders);
    }

    if (payload?.confirm !== 'DELETE_MY_ACCOUNT') {
      return jsonResponse({ error: 'Explicit confirmation phrase is required.' }, 400, corsHeaders);
    }

    // 1. Verify caller JWT signature and active user via Supabase Auth
    const userClient = deps.createUserClient(supabaseUrl, anonKey, authHeader);
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser(jwt);

    if (userError || !user?.id) {
      return jsonResponse(
        { error: 'Session is invalid or expired. Please sign in again.' },
        401,
        corsHeaders
      );
    }

    const currentNowMs = getNowMs();
    if (user.banned_until) {
      const bannedUntilMs = Date.parse(user.banned_until);
      if (Number.isFinite(bannedUntilMs) && bannedUntilMs > currentNowMs) {
        return jsonResponse(
          { error: 'Account access is restricted.', code: 'account_restricted' },
          403,
          corsHeaders
        );
      }
    }

    // 2. Fail-closed session-bound recent authentication check (`amr` + `session_id`)
    const recentAuth = verifySessionRecentAuth(authHeader, user.id, currentNowMs);
    if (!recentAuth.ok || !recentAuth.sessionId) {
      return jsonResponse(
        {
          error: recentAuth.error || 'Recent session authentication is required.',
          code: recentAuth.code || 'reauth_required',
        },
        recentAuth.status || 403,
        corsHeaders
      );
    }

    // 3. Privileged server-only admin client + explicit session revocation verification
    const adminClient = deps.createAdminClient(supabaseUrl, serviceRoleKey);

    const { data: sessionActive, error: sessionVerifyErr } = await adminClient.rpc(
      'algolens_verify_active_session',
      {
        p_user_id: user.id,
        p_session_id: recentAuth.sessionId,
      }
    );

    if (sessionVerifyErr) {
      return jsonResponse(
        { error: 'Unable to verify active session status.' },
        503,
        corsHeaders
      );
    }

    if (sessionActive !== true) {
      return jsonResponse(
        {
          error: 'Session has been revoked or expired. Please sign in again.',
          code: 'session_revoked',
        },
        401,
        corsHeaders
      );
    }

    const action = payload?.action || 'confirm_delete';
    const nowIso = new Date(currentNowMs).toISOString();

    // 4A. Issue short-lived, single-use, session-bound deletion challenge (bounded)
    const releaseExpiredDeletionLocks = async (referenceMs: number) => {
      const staleLeaseIso = new Date(referenceMs - DELETION_LOCK_LEASE_MS).toISOString();
      const { error } = await adminClient
        .from('account_deletion_challenges')
        .update({ deletion_started_at: null })
        .eq('user_id', user.id)
        .not('deletion_started_at', 'is', null)
        .lte('deletion_started_at', staleLeaseIso);
      return error;
    };

    if (action === 'issue_challenge') {
      const issueNowMs = getNowMs();
      const nowIso = new Date(issueNowMs).toISOString();
      const staleLockErr = await releaseExpiredDeletionLocks(issueNowMs);
      if (staleLockErr) {
        return jsonResponse(
          { error: 'Unable to verify deletion state. Ensure deletion migrations are applied.' },
          500,
          corsHeaders
        );
      }

      const { data: inFlightRow, error: inFlightErr } = await adminClient
        .from('account_deletion_challenges')
        .select('id')
        .eq('user_id', user.id)
        .not('deletion_started_at', 'is', null)
        .limit(1)
        .maybeSingle();

      if (inFlightErr) {
        return jsonResponse(
          { error: 'Unable to verify deletion state. Ensure deletion migrations are applied.' },
          500,
          corsHeaders
        );
      }

      if (inFlightRow) {
        return jsonResponse(
          {
            error: 'Account deletion is already in progress.',
            code: 'deletion_in_progress',
          },
          409,
          corsHeaders
        );
      }

      // Explicitly invalidate prior unconsumed challenges for this session and inspect errors
      const { error: invalidateErr } = await adminClient
        .from('account_deletion_challenges')
        .update({ consumed_at: nowIso })
        .eq('user_id', user.id)
        .eq('session_id', recentAuth.sessionId)
        .is('consumed_at', null);

      if (invalidateErr) {
        return jsonResponse(
          { error: 'Unable to invalidate prior deletion authorization.' },
          500,
          corsHeaders
        );
      }

      // Prune expired non-active challenges to prevent unbounded database growth
      const { error: pruneErr } = await adminClient
        .from('account_deletion_challenges')
        .delete()
        .eq('user_id', user.id)
        .is('deletion_started_at', null)
        .lte('expires_at', nowIso);

      if (pruneErr) {
        return jsonResponse(
          { error: 'Unable to clean up expired deletion challenges.' },
          500,
          corsHeaders
        );
      }

      // Enforce per-user bounded challenge issuance within the active TTL window
      const { count: recentCount, error: countErr } = await adminClient
        .from('account_deletion_challenges')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gt('expires_at', nowIso);

      if (countErr) {
        return jsonResponse(
          { error: 'Unable to verify deletion challenge quota.' },
          500,
          corsHeaders
        );
      }

      if ((recentCount ?? 0) >= MAX_CHALLENGES_PER_USER_WINDOW) {
        return jsonResponse(
          {
            error: 'Too many deletion authorization requests. Please wait a few minutes before retrying.',
            code: 'rate_limit_exceeded',
          },
          429,
          corsHeaders
        );
      }

      const challengeToken = generateChallengeTokenHex();
      const tokenHash = await sha256Hex(challengeToken);
      const expiresAt = new Date(currentNowMs + DELETION_CHALLENGE_TTL_MS).toISOString();

      const { error: insertErr } = await adminClient.from('account_deletion_challenges').insert({
        user_id: user.id,
        session_id: recentAuth.sessionId,
        token_hash: tokenHash,
        expires_at: expiresAt,
        attempt_count: 0,
      });

      if (insertErr) {
        return jsonResponse(
          {
            error:
              'Unable to initialize deletion authorization. Ensure deletion migrations are applied.',
          },
          500,
          corsHeaders
        );
      }

      return jsonResponse({ challengeToken, expiresAt }, 200, corsHeaders);
    }

    if (action !== 'confirm_delete') {
      return jsonResponse({ error: 'Unsupported deletion action.' }, 400, corsHeaders);
    }

    // 4B. Validate format BEFORE any database or storage side effects
    if (!isValidChallengeTokenFormat(payload?.challengeToken)) {
      return jsonResponse(
        {
          error: 'A valid single-use account deletion authorization token is required.',
          code: 'invalid_challenge',
        },
        403,
        corsHeaders
      );
    }

    const providedHash = await sha256Hex(payload.challengeToken.toLowerCase());
    const claimIso = new Date(currentNowMs).toISOString();

    const staleConfirmLockErr = await releaseExpiredDeletionLocks(currentNowMs);
    if (staleConfirmLockErr) {
      return jsonResponse(
        { error: 'Unable to verify deletion authorization state.' },
        500,
        corsHeaders
      );
    }

    // Prevent concurrent deletion flows across different challenges for the same user
    const { data: activeDeletionRow, error: activeDeletionErr } = await adminClient
      .from('account_deletion_challenges')
      .select('id')
      .eq('user_id', user.id)
      .not('deletion_started_at', 'is', null)
      .limit(1)
      .maybeSingle();

    if (activeDeletionErr) {
      return jsonResponse(
        { error: 'Unable to verify deletion authorization state.' },
        500,
        corsHeaders
      );
    }

    if (activeDeletionRow) {
      return jsonResponse(
        {
          error: 'Account deletion is already in progress for this account.',
          code: 'deletion_in_progress',
        },
        409,
        corsHeaders
      );
    }

    // 5. Atomically claim and lock the challenge BEFORE any destructive storage operations begin
    const { data: claimedRow, error: claimErr } = await adminClient
      .from('account_deletion_challenges')
      .update({
        consumed_at: claimIso,
        deletion_started_at: claimIso,
      })
      .eq('token_hash', providedHash)
      .eq('user_id', user.id)
      .eq('session_id', recentAuth.sessionId)
      .is('consumed_at', null)
      .is('deletion_started_at', null)
      .gt('expires_at', claimIso)
      .lt('attempt_count', MAX_CHALLENGE_RECOVERY_ATTEMPTS)
      .select('id, expires_at, attempt_count')
      .maybeSingle();

    if (claimErr) {
      if (claimErr.code === '23505') {
        return jsonResponse(
          {
            error: 'Account deletion is already in progress for this account.',
            code: 'deletion_in_progress',
          },
          409,
          corsHeaders
        );
      }
      return jsonResponse(
        { error: 'Unable to verify deletion authorization.' },
        500,
        corsHeaders
      );
    }

    if (!claimedRow) {
      // Read-only diagnostic lookup to distinguish expired vs invalid/replayed/cross-account/cross-session
      const { data: existingRow, error: lookupErr } = await adminClient
        .from('account_deletion_challenges')
        .select('id, expires_at, consumed_at, attempt_count')
        .eq('token_hash', providedHash)
        .eq('user_id', user.id)
        .eq('session_id', recentAuth.sessionId)
        .maybeSingle();

      if (lookupErr) {
        return jsonResponse(
          { error: 'Unable to verify deletion authorization.' },
          500,
          corsHeaders
        );
      }

      const existingExpMs = existingRow ? Date.parse(existingRow.expires_at) : NaN;
      if (
        existingRow &&
        existingRow.consumed_at === null &&
        (!Number.isFinite(existingExpMs) || existingExpMs <= currentNowMs)
      ) {
        return jsonResponse(
          {
            error: 'Account deletion authorization has expired. Please confirm deletion again.',
            code: 'challenge_expired',
          },
          403,
          corsHeaders
        );
      }

      return jsonResponse(
        {
          error: 'Account deletion authorization is invalid or has already been used.',
          code: 'invalid_challenge',
        },
        403,
        corsHeaders
      );
    }

    let currentLeaseIso = claimIso;
    let currentLeaseMs = Date.parse(claimIso);

    const verifyAndRenewLease = async () => {
      const nowMs = getNowMs();
      if (!Number.isFinite(currentLeaseMs) || nowMs - currentLeaseMs >= DELETION_LOCK_LEASE_MS) {
        return { ok: false, lostOwnership: true, error: null };
      }
      const renewIso = new Date(nowMs).toISOString();
      const staleCutoffIso = new Date(nowMs - DELETION_LOCK_LEASE_MS).toISOString();
      const { data: renewedRow, error: renewErr } = await adminClient
        .from('account_deletion_challenges')
        .update({ deletion_started_at: renewIso })
        .eq('id', claimedRow.id)
        .eq('user_id', user.id)
        .eq('consumed_at', claimIso)
        .eq('deletion_started_at', currentLeaseIso)
        .gt('deletion_started_at', staleCutoffIso)
        .select('id, deletion_started_at')
        .maybeSingle();

      if (renewErr) {
        return { ok: false, lostOwnership: false, error: renewErr };
      }
      if (!renewedRow) {
        return { ok: false, lostOwnership: true, error: null };
      }
      currentLeaseIso = String(renewedRow.deletion_started_at || renewIso);
      currentLeaseMs = Date.parse(currentLeaseIso);
      return { ok: true, lostOwnership: false, error: null };
    };

    const releaseClaimIfRecoverable = async () => {
      const nextAttempts = Number(claimedRow.attempt_count ?? 0) + 1;
      const expiresMs = Date.parse(claimedRow.expires_at);
      const stillValid = Number.isFinite(expiresMs) && expiresMs > getNowMs();

      if (nextAttempts < MAX_CHALLENGE_RECOVERY_ATTEMPTS && stillValid) {
        const { data: rolledBackRow, error: rollbackErr } = await adminClient
          .from('account_deletion_challenges')
          .update({
            consumed_at: null,
            deletion_started_at: null,
            attempt_count: nextAttempts,
          })
          .eq('id', claimedRow.id)
          .eq('consumed_at', claimIso)
          .eq('deletion_started_at', currentLeaseIso)
          .select('id')
          .maybeSingle();

        return {
          rolledBack: !rollbackErr && Boolean(rolledBackRow),
          lostOwnership: !rollbackErr && !rolledBackRow,
          error: rollbackErr || null,
        };
      }

      // Recovery budget exhausted or challenge expired: release deletion lock while keeping consumed_at set
      const { data: clearedRow, error: lockClearErr } = await adminClient
        .from('account_deletion_challenges')
        .update({
          deletion_started_at: null,
          attempt_count: nextAttempts,
        })
        .eq('id', claimedRow.id)
        .eq('consumed_at', claimIso)
        .eq('deletion_started_at', currentLeaseIso)
        .select('id')
        .maybeSingle();

      return {
        rolledBack: false,
        lostOwnership: !lockClearErr && !clearedRow,
        error: lockClearErr || null,
      };
    };

    const preCleanupLease = await verifyAndRenewLease();
    if (!preCleanupLease.ok) {
      return jsonResponse(
        preCleanupLease.lostOwnership
          ? {
              error: 'Account deletion operation lease expired or was superseded.',
              code: 'deletion_lease_lost',
            }
          : { error: 'Unable to verify deletion operation lease.' },
        preCleanupLease.lostOwnership ? 409 : 500,
        corsHeaders
      );
    }

    // 6. Clean up ALL stored avatar objects (paginated & folder-aware) before deleting user
    const avatarBucket = adminClient.storage.from('avatars');
    const avatarCleanup = await removeAllUserAvatars(avatarBucket, user.id);
    if (!avatarCleanup.ok) {
      const recovery = await releaseClaimIfRecoverable();
      if (recovery.error) {
        return jsonResponse(
          {
            error: 'Unable to remove stored avatar files and challenge recovery state failed.',
            code: 'storage_cleanup_recovery_failed',
          },
          500,
          corsHeaders
        );
      }
      if (recovery.lostOwnership) {
        return jsonResponse(
          {
            error: 'Account deletion operation lease expired or was superseded during storage cleanup.',
            code: 'deletion_lease_lost',
          },
          409,
          corsHeaders
        );
      }
      return jsonResponse(
        {
          error: avatarCleanup.error || 'Unable to remove stored avatar files.',
          code: recovery.rolledBack ? 'storage_cleanup_failed_retryable' : 'storage_cleanup_failed',
        },
        500,
        corsHeaders
      );
    }

    // Renew and verify operation lease ownership immediately before irreversible auth user deletion
    const preDeleteLease = await verifyAndRenewLease();
    if (!preDeleteLease.ok) {
      return jsonResponse(
        preDeleteLease.lostOwnership
          ? {
              error: 'Account deletion operation lease expired or was superseded before account deletion.',
              code: 'deletion_lease_lost',
            }
          : { error: 'Unable to verify deletion operation lease before account deletion.' },
        preDeleteLease.lostOwnership ? 409 : 500,
        corsHeaders
      );
    }

    // 7. Delete auth user (ON DELETE CASCADE removes profiles, preferences, progress, bookmarks, activity, policy acceptances, challenges)
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
    const alreadyDeleted =
      Boolean(deleteError) &&
      ((deleteError as { status?: number })?.status === 404 ||
        /user\s+not\s+found/i.test(String(deleteError?.message || '')));
    if (deleteError && !alreadyDeleted) {
      const recovery = await releaseClaimIfRecoverable();
      if (recovery.error) {
        return jsonResponse(
          {
            error: 'Failed to delete authentication account and challenge recovery failed.',
            code: 'auth_delete_recovery_failed',
          },
          500,
          corsHeaders
        );
      }
      if (recovery.lostOwnership) {
        return jsonResponse(
          {
            error: 'Account deletion operation lease expired or was superseded during account deletion.',
            code: 'deletion_lease_lost',
          },
          409,
          corsHeaders
        );
      }
      return jsonResponse(
        {
          error: 'Failed to delete authentication account.',
          code: recovery.rolledBack ? 'auth_delete_failed_retryable' : 'auth_delete_failed',
        },
        500,
        corsHeaders
      );
    }

    // 8. Post-deletion final storage sweep to eliminate any objects uploaded during the deletion window
    const postSweep = await removeAllUserAvatars(avatarBucket, user.id);
    if (!postSweep.ok) {
      return jsonResponse(
        {
          error: 'Authentication account deleted, but final avatar cleanup failed.',
          code: 'post_delete_storage_cleanup_failed',
        },
        500,
        corsHeaders
      );
    }

    return jsonResponse(
      {
        deleted: true,
        ...(alreadyDeleted ? { alreadyDeleted: true } : {}),
        removedAvatarCount: avatarCleanup.removedCount + postSweep.removedCount,
      },
      200,
      corsHeaders
    );
  };
}
