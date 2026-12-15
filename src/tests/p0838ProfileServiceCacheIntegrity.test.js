import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  validateAvatarFile, getAvatarSignedUrl, clearProfileCaches,
} from '../services/profileService.js';

const mocks = vi.hoisted(() => ({ getClient: vi.fn(), sign: vi.fn() }));
vi.mock('../auth/authConfig.js', () => ({ isSupabaseConfigured: () => true }));
vi.mock('../auth/supabaseClient.js', () => ({ getSupabaseClient: mocks.getClient }));

function deferred() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}

describe('Profile signed URL cache lifecycle', () => {
  beforeEach(() => {
    clearProfileCaches();
    vi.resetAllMocks();
    mocks.sign.mockImplementation(async path => ({
      data: { signedUrl: `https://example.invalid/${path}` }, error: null,
    }));
    mocks.getClient.mockResolvedValue({
      storage: { from: () => ({ createSignedUrl: mocks.sign }) },
    });
  });
  afterEach(() => clearProfileCaches());

  it.each([NaN, Infinity, -Infinity, 0, -1])('rejects invalid file size %s', size => {
    expect(validateAvatarFile({ type: 'image/png', size }).valid).toBe(false);
  });

  it('rejects non-string paths without invoking the client', async () => {
    expect(await getAvatarSignedUrl({ path: 'a/avatar.png' }, 'a')).toBeNull();
    expect(mocks.getClient).not.toHaveBeenCalled();
  });

  it('rejects paths from another account before reading a cached URL', async () => {
    expect(await getAvatarSignedUrl('a/avatar.png', 'a')).toBeTruthy();
    expect(await getAvatarSignedUrl('a/avatar.png', 'b')).toBeNull();
    expect(mocks.sign).toHaveBeenCalledTimes(1);
  });

  it('does not start signing after cache invalidation during client loading', async () => {
    const gate = deferred();
    const client = await mocks.getClient();
    mocks.getClient.mockReturnValueOnce(gate.promise);
    const request = getAvatarSignedUrl('a/avatar.png', 'a');
    clearProfileCaches();
    gate.resolve(client);
    expect(await request).toBeNull();
    expect(mocks.sign).not.toHaveBeenCalled();
  });

  it('discards a late signed URL after invalidation and obtains a fresh one', async () => {
    const gate = deferred();
    mocks.sign.mockReturnValueOnce(gate.promise);
    const request = getAvatarSignedUrl('a/avatar.png', 'a');
    await vi.waitFor(() => expect(mocks.sign).toHaveBeenCalledTimes(1));
    clearProfileCaches();
    gate.resolve({ data: { signedUrl: 'https://example.invalid/obsolete' }, error: null });
    expect(await request).toBeNull();
    expect(await getAvatarSignedUrl('a/avatar.png', 'a'))
      .toBe('https://example.invalid/a/avatar.png');
    expect(mocks.sign).toHaveBeenCalledTimes(2);
  });

  it('bounds the cache and evicts the oldest URL', async () => {
    for (let i = 0; i < 65; i += 1) {
      expect(await getAvatarSignedUrl(`a/avatar-${i}.png`, 'a')).toBeTruthy();
    }
    await getAvatarSignedUrl('a/avatar-64.png', 'a');
    expect(mocks.sign).toHaveBeenCalledTimes(65);
    await getAvatarSignedUrl('a/avatar-0.png', 'a');
    expect(mocks.sign).toHaveBeenCalledTimes(66);
  });

  it('does not cache an invalid signed URL response', async () => {
    mocks.sign.mockResolvedValueOnce({ data: { signedUrl: {} }, error: null });
    expect(await getAvatarSignedUrl('a/avatar.png', 'a')).toBeNull();
    expect(await getAvatarSignedUrl('a/avatar.png', 'a')).toBeTruthy();
    expect(mocks.sign).toHaveBeenCalledTimes(2);
  });
});
