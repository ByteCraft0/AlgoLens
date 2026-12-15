import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  safeGetItem, safeSetItem, setActiveAccountScope,
  clearAccountScopedStorage, getStoredProgress, saveStoredProgress,
  resetStoredProgress, getStoredBookmarkMap, saveStoredBookmarkMap,
  getSavedAlgorithmIds, toggleSavedAlgorithmLocal,
  resetStoredSettings, getStoredSettings,
} from '../services/storageService.js';

describe('Storage cache and account boundaries', () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveAccountScope(null);
  });
  afterEach(() => {
    setActiveAccountScope(null);
    localStorage.clear();
  });

  it('does not expose the stored snapshot through the original write object', () => {
    const data = { nested: { value: 1 }, list: [2] };
    expect(safeSetItem('cache-test', data)).toBe(true);
    data.nested.value = 9;
    data.list.push(3);
    expect(safeGetItem('cache-test', null)).toEqual({
      nested: { value: 1 }, list: [2],
    });
  });

  it('does not expose the cached object through repeated reads', () => {
    localStorage.setItem('cache-test', '{"nested":{"value":1}}');
    const first = safeGetItem('cache-test', null);
    first.nested.value = 7;
    const second = safeGetItem('cache-test', null);
    expect(second.nested.value).toBe(1);
    second.nested.value = 8;
    expect(safeGetItem('cache-test', null).nested.value).toBe(1);
    expect(JSON.parse(localStorage.getItem('cache-test')).nested.value).toBe(1);
  });

  it('reads serialized rather than pre-serialization values', () => {
    expect(safeSetItem('cache-test', {
      timestamp: new Date('2026-01-01T00:00:00Z'),
      value: NaN,
      omitted: undefined,
    })).toBe(true);
    expect(safeGetItem('cache-test', null)).toEqual({
      timestamp: '2026-01-01T00:00:00.000Z', value: null,
    });
  });

  it('does not overwrite valid storage with unserializable undefined', () => {
    expect(safeSetItem('cache-test', { value: 1 })).toBe(true);
    expect(safeSetItem('cache-test', undefined)).toBe(false);
    expect(safeGetItem('cache-test', null)).toEqual({ value: 1 });
  });

  it('observes external replacements even when an old read is cached', () => {
    safeSetItem('cache-test', { value: 1 });
    expect(safeGetItem('cache-test', null)).toEqual({ value: 1 });
    localStorage.setItem('cache-test', '{"value":2}');
    expect(safeGetItem('cache-test', null)).toEqual({ value: 2 });
  });

  it('clears only exact account suffixes and preserves guest records', () => {
    const base = 'algolens_progress_v1';
    for (const key of [
      base, `${base}::acct:user`, `${base}::acct:user-other`,
      'algolens_account_user_preferences', 'algolens_account_user-other_preferences',
    ]) {
      safeSetItem(key, { kept: true });
    }
    clearAccountScopedStorage('user');
    expect(localStorage.getItem(`${base}::acct:user`)).toBeNull();
    expect(localStorage.getItem('algolens_account_user_preferences')).toBeNull();
    for (const key of [
      base, `${base}::acct:user-other`,
      'algolens_account_user-other_preferences',
    ]) {
      expect(safeGetItem(key, null)).toEqual({ kept: true });
    }
  });

  it.each([null, [], 'bad', 42])('rejects malformed progress topics %j', topics => {
    safeSetItem('algolens_progress_v1', { version: 1, topics });
    expect(getStoredProgress().topics).toEqual({});
    expect(saveStoredProgress({ topics }).topics).toEqual({});
    expect(getStoredProgress().topics).toEqual({});
  });

  it('returns independent empty progress defaults for each account', () => {
    const first = getStoredProgress('a');
    first.topics.example = { status: 'completed' };
    expect(getStoredProgress('b').topics).toEqual({});
    expect(getStoredProgress('a').topics).toEqual({});
  });

  it('does not leak mutation of a reset result to other accounts', () => {
    const reset = resetStoredProgress('a');
    reset.topics.example = { status: 'completed' };
    expect(getStoredProgress('b').topics).toEqual({});
    expect(getStoredProgress('a').topics).toEqual({});
  });

  it.each([null, [], 'bad', 42])('recovers malformed bookmark items %j', items => {
    safeSetItem('algolens_saved_algorithms_v1', { version: 1, items });
    expect(getStoredBookmarkMap().items).toEqual({});
    expect(getSavedAlgorithmIds()).toEqual([]);
    expect(saveStoredBookmarkMap({ items }).items).toEqual({});
    expect(toggleSavedAlgorithmLocal('bubble-sort').saved).toBe(true);
    expect(getSavedAlgorithmIds()).toEqual(['bubble-sort']);
  });

  it('does not expose the default settings object through reset', () => {
    const settings = resetStoredSettings();
    settings.theme = 'corrupted';
    localStorage.removeItem('algolens_settings_v1');
    expect(getStoredSettings().theme).toBe('dark');
  });
});
