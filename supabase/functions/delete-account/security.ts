// Pure, runtime-agnostic security helpers for the `delete-account` Edge Function.
// Shared with automated security contract tests.

export const RECENT_AUTH_MAX_AGE_SECONDS = 15 * 60; // 15 minutes
export const FUTURE_CLOCK_SKEW_SECONDS = 60;
export const DELETION_CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const MAX_CHALLENGES_PER_USER_WINDOW = 5;
export const MAX_CHALLENGE_RECOVERY_ATTEMPTS = 2; // Initial attempt + at most 1 bounded retry

// Only verified interactive authentication methods accepted for privileged account deletion.
export const VERIFIED_AUTH_METHODS = new Set([
  'password',
  'otp',
  'magiclink',
  'recovery',
  'oauth',
  'sso/saml',
  'totp',
  'webauthn',
]);

export const DEFAULT_ALLOWED_ORIGINS = [
  'https://algolens-ezc.pages.dev',
  'https://bytecraft0.github.io',
  'http://localhost:5173',
  'http://localhost:4173',
];

export interface VerifiedJwtClaims {
  sub?: unknown;
  session_id?: unknown;
  amr?: unknown;
  exp?: unknown;
  is_anonymous?: unknown;
  role?: unknown;
}

export interface RecentAuthResult {
  ok: boolean;
  status?: number;
  code?: string;
  error?: string;
  sessionId?: string;
  authTimestampSeconds?: number;
  authMethod?: string;
}

/**
 * Parse allowed CORS origins from ALLOWED_ORIGINS env var or safe defaults.
 * Note: CORS is browser origin control only and never substitutes for authentication.
 */
export function parseAllowedOrigins(rawEnv?: string | null): string[] {
  if (!rawEnv || !rawEnv.trim()) {
    return [...DEFAULT_ALLOWED_ORIGINS];
  }
  const parsed = rawEnv
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin !== '*' && /^https?:\/\//i.test(origin));
  return parsed.length > 0 ? parsed : [...DEFAULT_ALLOWED_ORIGINS];
}

export function resolveCorsHeaders(
  requestOrigin: string | null,
  allowedOrigins: string[]
): { headers: Record<string, string>; originAllowed: boolean } {
  const baseHeaders: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };

  if (!requestOrigin) {
    return { headers: baseHeaders, originAllowed: true };
  }

  const normalizedOrigin = requestOrigin.trim().replace(/\/+$/, '');
  if (allowedOrigins.includes(normalizedOrigin)) {
    return {
      headers: {
        ...baseHeaders,
        'Access-Control-Allow-Origin': normalizedOrigin,
      },
      originAllowed: true,
    };
  }

  return { headers: baseHeaders, originAllowed: false };
}

/**
 * Decode JWT payload after `auth.getUser()` has verified the signature and session.
 */
export function decodeJwtPayload(authHeader: string): VerifiedJwtClaims | null {
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const jsonStr = new TextDecoder().decode(
      Uint8Array.from(atob(padded), (ch) => ch.charCodeAt(0))
    );
    const parsed = JSON.parse(jsonStr);
    return parsed && typeof parsed === 'object' ? (parsed as VerifiedJwtClaims) : null;
  } catch {
    return null;
  }
}

/**
 * Fail-closed session-bound recent authentication verification using Supabase JWT `amr` claims.
 * - Rejects anonymous sessions, expired JWTs, missing/invalid `session_id`, and unsupported `amr` methods.
 * - Never falls back to account-level `user.last_sign_in_at` and never allows missing/invalid timestamps.
 */
export function verifySessionRecentAuth(
  authHeader: string,
  expectedUserId: string,
  nowMs: number = Date.now(),
  maxAgeSeconds: number = RECENT_AUTH_MAX_AGE_SECONDS
): RecentAuthResult {
  const claims = decodeJwtPayload(authHeader);
  if (!claims) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_session_token',
      error: 'Session token could not be verified. Please sign in again.',
    };
  }

  if (typeof claims.sub !== 'string' || claims.sub !== expectedUserId) {
    return {
      ok: false,
      status: 401,
      code: 'subject_mismatch',
      error: 'Session subject mismatch. Please sign in again.',
    };
  }

  const nowSec = Math.floor(nowMs / 1000);
  if (typeof claims.exp === 'number' && (!Number.isFinite(claims.exp) || claims.exp <= nowSec)) {
    return {
      ok: false,
      status: 401,
      code: 'token_expired',
      error: 'Session token has expired. Please sign in again.',
    };
  }

  if (claims.is_anonymous === true || claims.role === 'anon') {
    return {
      ok: false,
      status: 403,
      code: 'reauth_required',
      error: 'Anonymous sessions cannot perform account deletion.',
    };
  }

  if (typeof claims.session_id !== 'string' || !claims.session_id.trim()) {
    return {
      ok: false,
      status: 403,
      code: 'reauth_required',
      error: 'Session-bound recent authentication is required before deleting your account.',
    };
  }

  if (!Array.isArray(claims.amr) || claims.amr.length === 0) {
    return {
      ok: false,
      status: 403,
      code: 'reauth_required',
      error: 'Recent authentication timestamp is unavailable for this session. Please re-verify your identity.',
    };
  }

  let latestAuthSec = -Infinity;
  let latestAuthMethod = '';
  let sawUnsupportedMethod = false;

  for (const entry of claims.amr) {
    if (!entry || typeof entry !== 'object') continue;
    const rawMethod = (entry as { method?: unknown }).method;
    const ts = (entry as { timestamp?: unknown }).timestamp;
    if (typeof rawMethod !== 'string' || !rawMethod.trim()) continue;
    const method = rawMethod.trim();
    if (!VERIFIED_AUTH_METHODS.has(method)) {
      sawUnsupportedMethod = true;
      continue;
    }
    if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) continue;
    if (ts > nowSec + FUTURE_CLOCK_SKEW_SECONDS) continue;
    if (ts > latestAuthSec) {
      latestAuthSec = ts;
      latestAuthMethod = method;
    }
  }

  if (!Number.isFinite(latestAuthSec)) {
    return {
      ok: false,
      status: 403,
      code: 'reauth_required',
      error: sawUnsupportedMethod
        ? 'Session authentication method is not verified for account deletion. Please re-verify your identity.'
        : 'Recent session authentication could not be confirmed. Please re-verify your identity.',
    };
  }

  const ageSeconds = nowSec - latestAuthSec;
  if (ageSeconds < 0 || ageSeconds > maxAgeSeconds) {
    return {
      ok: false,
      status: 403,
      code: 'reauth_required',
      error: 'Recent authentication required. Please re-verify your identity before deleting your account.',
    };
  }

  return {
    ok: true,
    sessionId: claims.session_id.trim(),
    authTimestampSeconds: latestAuthSec,
    authMethod: latestAuthMethod,
  };
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateChallengeTokenHex(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isValidChallengeTokenFormat(token: unknown): token is string {
  return typeof token === 'string' && /^[a-f0-9]{64}$/i.test(token);
}

export interface StorageListItem {
  id: string | null;
  name: string;
}

export interface StorageBucketApi {
  list(
    path?: string,
    options?: { limit?: number; offset?: number }
  ): Promise<{ data: StorageListItem[] | null; error: { message?: string } | null }>;
  remove(paths: string[]): Promise<{ data: unknown; error: { message?: string } | null }>;
}

const STORAGE_PAGE_SIZE = 100;

/**
 * Paginated, subfolder-safe cleanup for all storage objects under `avatars/<userId>/...`.
 * Halts immediately on any list or remove error so the account is never deleted prematurely.
 */
export async function removeAllUserAvatars(
  bucket: StorageBucketApi,
  userId: string
): Promise<{ ok: boolean; removedCount: number; error?: string }> {
  if (!userId || typeof userId !== 'string' || userId.includes('/') || userId.includes('..')) {
    return { ok: false, removedCount: 0, error: 'Invalid user storage prefix.' };
  }

  const queue: string[] = [userId];
  const filePaths: string[] = [];

  while (queue.length > 0) {
    const prefix = queue.shift()!;
    let offset = 0;

    while (true) {
      const { data: items, error: listError } = await bucket.list(prefix, {
        limit: STORAGE_PAGE_SIZE,
        offset,
      });

      if (listError) {
        return { ok: false, removedCount: 0, error: 'Unable to list stored avatar files.' };
      }

      const batch = Array.isArray(items) ? items : [];
      for (const item of batch) {
        if (!item?.name) continue;
        const fullPath = `${prefix}/${item.name}`;
        // Supabase Storage returns id === null for nested folder entries
        if (item.id === null) {
          queue.push(fullPath);
        } else {
          filePaths.push(fullPath);
        }
      }

      if (batch.length < STORAGE_PAGE_SIZE) {
        break;
      }
      offset += batch.length;
    }
  }

  let removedCount = 0;
  for (let i = 0; i < filePaths.length; i += STORAGE_PAGE_SIZE) {
    const chunk = filePaths.slice(i, i + STORAGE_PAGE_SIZE);
    const { error: removeError } = await bucket.remove(chunk);
    if (removeError) {
      return {
        ok: false,
        removedCount,
        error: 'Unable to delete all stored avatar files. Retry safely.',
      };
    }
    removedCount += chunk.length;
  }

  return { ok: true, removedCount };
}
