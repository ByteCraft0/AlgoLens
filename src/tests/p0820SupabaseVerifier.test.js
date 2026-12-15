import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  assertAuthOrRlsRejection,
  assertRlsFilteredEmpty,
  assertStorageObjectAbsent,
  assertStorageRejected,
  assertUserDeleted,
  expireIssuedChallenge,
  validateLiveVerifierEnvironment,
} from '../../scripts/rlsVerifierHelpers.mjs';

const ref = 'mtvefrxhwlmtowrhqsuh';
const protectedRef = 'qzbgpjqaervfmhuvgdgc';
const host = `${ref}.supabase.co`;
const env = {
  SUPABASE_TEST_PROJECT_REF: ref,
  SUPABASE_TEST_URL: `https://${host}`,
  SUPABASE_TEST_ANON_KEY: 'unit-public',
  SUPABASE_TEST_SERVICE_ROLE_KEY: 'unit-service',
  ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST: 'true',
};
const argv = ['--require-live', '--confirm-isolated-test-project'];
const validate = (overrides) =>
  validateLiveVerifierEnvironment({ env: { ...env, ...overrides }, argv });

describe('isolated Supabase verifier configuration', () => {
  it('requires both destructive opt-in and isolated confirmation', () => {
    expect(validate({}).status).toBe('ready');
    expect(validate({ ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST: '' }).status).toBe('abort');
    expect(validateLiveVerifierEnvironment({ env, argv: [] }).status).toBe('abort');
  });

  it.each([
    `http://${host}`,
    `https://someone@${host}`,
    `https://${host}:443`,
    `https://${host}:123`,
    `https://${host}/x/..`,
    `https://${host}?`,
    `https://${host}#`,
    `https://${host}.example.org`,
    `https://${host}\\x`,
  ])('rejects unsafe URL %s', (url) => {
    expect(validate({ SUPABASE_TEST_URL: url }).status).toBe('abort');
  });

  it('rejects protected references, protected origins and other matching project pairs', () => {
    expect(validate({ SUPABASE_TEST_PROJECT_REF: protectedRef }).reason).toBe('protected_project');
    expect(validate({ SUPABASE_TEST_URL: `https://${protectedRef}.supabase.co` }).reason).toBe(
      'protected_project'
    );
    expect(
      validate({
        SUPABASE_TEST_PROJECT_REF: 'other',
        SUPABASE_TEST_URL: 'https://other.supabase.co',
      }).status
    ).toBe('abort');
    expect(validate({ SUPABASE_TEST_URL: `https://${host}/` }).supabaseUrl).toBe(
      env.SUPABASE_TEST_URL
    );
  });

  it('ignores app credentials and fails required live mode when test credentials are missing', () => {
    const appEnv = {
      SUPABASE_URL: env.SUPABASE_TEST_URL,
      VITE_SUPABASE_URL: env.SUPABASE_TEST_URL,
      SUPABASE_ANON_KEY: 'unused',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'unused',
      SUPABASE_SERVICE_ROLE_KEY: 'unused',
    };
    expect(validateLiveVerifierEnvironment({ env: appEnv, argv })).toMatchObject({
      status: 'pending',
      exitCode: 1,
    });
    expect(validateLiveVerifierEnvironment({ env: appEnv, argv: [] }).exitCode).toBe(0);
    expect(
      validateLiveVerifierEnvironment({ env: { ALGOLENS_ENV: ' Production ' }, argv }).reason
    ).toBe('production_env');
  });
});

describe('live evidence classification', () => {
  it('accepts SQLSTATE 42501 at the PostgREST authorization status only', () => {
    for (const status of [401, 403]) {
      expect(() =>
        assertAuthOrRlsRejection({ status, error: { code: '42501' } }, 'query')
      ).not.toThrow();
    }
    for (const [status, code] of [
      [401, 'PGRST301'],
      [403, 'InvalidJWT'],
      [404, '42P01'],
      [400, '23514'],
      [409, '23505'],
      [503, '42501'],
      [0, ''],
    ]) {
      expect(() =>
        assertAuthOrRlsRejection({ status, error: { code, message: 'policy' } }, 'query')
      ).toThrow();
    }
  });

  it('limits object-specific not-found evidence to probes against known objects', () => {
    const missing = { error: { status: 404, code: 'NoSuchKey' } };
    expect(() => assertStorageRejected(missing, 'download', { knownObject: true })).not.toThrow();
    const legacy = { error: { status: 404, code: 'not_found' } };
    expect(() => assertStorageRejected(legacy, 'download', { knownObject: true })).not.toThrow();
    expect(() => assertStorageRejected(missing, 'upload')).toThrow();
    expect(() =>
      assertStorageRejected({ error: { status: 403, code: 'AccessDenied' } }, 'upload')
    ).not.toThrow();
    for (const [status, code] of [
      [404, 'NoSuchBucket'],
      [401, 'InvalidJWT'],
      [400, 'InvalidMimeType'],
      [403, 'InvalidSignature'],
      [500, 'NoSuchKey'],
    ]) {
      expect(() =>
        assertStorageRejected({ error: { status, code } }, 'download', { knownObject: true })
      ).toThrow();
    }
  });

  it('requires independent successful lists and object-specific absence', () => {
    const absent = (listResult, error) =>
      assertStorageObjectAbsent({
        listResult,
        downloadResult: { error },
        objectPath: 'user/avatar.png',
        label: 'cleanup',
      });
    const list = { data: [], error: null };
    const legacy = { status: 400, statusCode: '404', message: 'Object not found' };
    expect(() => absent(list, legacy)).not.toThrow();
    expect(() => absent({ data: [{ name: 'avatar.png' }], error: null }, legacy)).toThrow();
    expect(() => absent({ error: { status: 503 } }, legacy)).toThrow();
    expect(() => absent(list, { status: 400, message: 'Invalid request' })).toThrow();
    for (const result of [
      {},
      { data: null, error: null },
      { data: [], error: { code: '42P01' } },
    ]) {
      expect(() => assertRlsFilteredEmpty(result, 'cleanup')).toThrow();
    }
    for (const result of [
      {},
      { data: {}, error: null },
      { data: { user: null }, error: null },
      { data: { user: null }, error: { status: 404, code: 'route_missing' } },
    ]) {
      expect(() => assertUserDeleted(result, 'user')).toThrow();
    }
  });
});

it('backdates exactly one current-run unconsumed challenge using schema-valid timestamps', async () => {
  const query = {};
  for (const method of ['from', 'update', 'eq', 'is', 'select']) query[method] = vi.fn(() => query);
  query.single = vi.fn().mockResolvedValue({ data: { id: 'issued' }, error: null });
  const token = 'ac'.repeat(32);
  const now = Date.UTC(2026, 11, 13);
  await expireIssuedChallenge(query, 'test-user', token, now);
  const [dates] = query.update.mock.calls[0];
  expect(Date.parse(dates.created_at)).toBeLessThan(Date.parse(dates.expires_at));
  expect(Date.parse(dates.expires_at)).toBeLessThan(now);
  expect(query.from).toHaveBeenCalledWith('account_deletion_challenges');
  expect(query.eq.mock.calls).toEqual([
    ['user_id', 'test-user'],
    ['token_hash', createHash('sha256').update(token).digest('hex')],
  ]);
  expect(query.is).toHaveBeenCalledWith('consumed_at', null);
  query.single.mockResolvedValue({ data: null, error: { code: 'PGRST116' } });
  await expect(expireIssuedChallenge(query, 'test-user', token, now)).rejects.toThrow();
  await expect(expireIssuedChallenge(query, 'test-user', '', now)).rejects.toThrow();
  expect(query.update).toHaveBeenCalledTimes(2);
});
