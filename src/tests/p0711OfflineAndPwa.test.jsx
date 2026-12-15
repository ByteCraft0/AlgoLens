import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { isCacheableRequestPolicy } from '../offline/swPolicy.js';
import { evaluateRuntimeOfflineStatus, OFFLINE_STATUS } from '../offline/offlineRuntimeStatus.js';
import {
  ARCHIVE_LIMITS,
  exportProjectArchive,
  validateAndParseProjectArchive,
} from '../offline/projectArchive.js';
import {
  clearAllRecoverySnapshots,
  getNewerRecoverySnapshot,
  saveRecoverySnapshot,
} from '../offline/projectRecovery.js';
import { formatBytes, getStorageInventory } from '../offline/storageInventory.js';
import { setActiveAccountScope } from '../services/storageService.js';
import { ConnectivityStatusBar } from '../components/offline/ConnectivityStatusBar.jsx';

describe('P07.11 Offline-First and PWA Architecture', () => {
  beforeEach(() => {
    setActiveAccountScope('p0711-test-user');
    clearAllRecoverySnapshots();
  });

  it('ships a valid GitHub Pages-compatible PWA manifest and scoped service worker', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/manifest.webmanifest');
    const swPath = path.resolve(process.cwd(), 'public/sw.js');
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(swPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    expect(manifest.short_name).toBe('AlgoLens');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
  });

  it('enforces strict Service Worker caching allowlist and never caches auth or Supabase APIs', () => {
    const origin = 'https://bytecraft0.github.io';
    expect(
      isCacheableRequestPolicy({
        url: 'https://bytecraft0.github.io/AlgoLens/assets/clangCompiler.worker-abc.js',
        origin,
        method: 'GET',
      })
    ).toBe(true);

    expect(
      isCacheableRequestPolicy({
        url: 'https://bytecraft0.github.io/AlgoLens/auth/v1/token',
        origin,
        method: 'GET',
      })
    ).toBe(false);

    expect(
      isCacheableRequestPolicy({
        url: 'https://xyz.supabase.co/rest/v1/projects',
        origin,
        method: 'GET',
      })
    ).toBe(false);

    expect(
      isCacheableRequestPolicy({
        url: 'https://bytecraft0.github.io/AlgoLens/assets/index.js',
        origin,
        method: 'GET',
        hasAuthorizationHeader: true,
      })
    ).toBe(false);
  });

  it('evaluates honest offline readiness without equating IndexedDB binaries with full offline SW readiness', () => {
    const assetsOnly = evaluateRuntimeOfflineStatus(
      { runtimeId: 'clang-wasi', status: 'ready', assetsCached: true, browserSupported: true },
      { serviceWorkerControlled: false }
    );
    expect(assetsOnly.status).toBe(OFFLINE_STATUS.CACHED_ASSETS_ONLY);
    expect(assetsOnly.offlineReady).toBe(false);

    const verified = evaluateRuntimeOfflineStatus(
      { runtimeId: 'clang-wasi', status: 'ready', assetsCached: true, browserSupported: true },
      { serviceWorkerControlled: true }
    );
    expect(verified.status).toBe(OFFLINE_STATUS.OFFLINE_VERIFIED);
    expect(verified.offlineReady).toBe(true);

    const py = evaluateRuntimeOfflineStatus({ runtimeId: 'python-pyodide' });
    expect(py.status).toBe(OFFLINE_STATUS.HTTP_CACHE_DEPENDENT);
    expect(py.offlineReady).toBe(false);
  });

  it('validates project archives and rejects path traversal, duplicates, and oversized payloads', () => {
    const validJson = exportProjectArchive({
      name: 'Valid Project',
      rawInput: '1 2',
      files: [{ id: 'f1', name: 'main.c', language: 'c', content: 'int main(void){return 0;}' }],
    });
    const parsed = validateAndParseProjectArchive(validJson);
    expect(parsed.files).toHaveLength(1);

    expect(() =>
      validateAndParseProjectArchive(
        JSON.stringify({ project: { name: 'Bad', files: [{ name: '../evil.js', content: '' }] } })
      )
    ).toThrow(/traversal/i);

    expect(() =>
      validateAndParseProjectArchive(
        JSON.stringify({
          project: {
            name: 'Dup',
            files: [
              { name: 'main.js', content: '' },
              { name: 'main.js', content: '' },
            ],
          },
        })
      )
    ).toThrow(/duplicate/i);

    expect(() => validateAndParseProjectArchive('x'.repeat(ARCHIVE_LIMITS.MAX_ARCHIVE_BYTES + 10))).toThrow(
      /exceeds maximum size/i
    );
  });

  it('manages recovery snapshots without overwriting newer saved projects and measures storage', async () => {
    const olderProj = {
      id: 'proj-rec-1',
      name: 'Recovery Test',
      updatedAt: '2026-12-12T01:00:00Z',
      files: [{ id: 'f1', name: 'main.js', language: 'js-subset', content: 'const x = 1;' }],
    };
    saveRecoverySnapshot(olderProj);

    const newerSaved = {
      ...olderProj,
      updatedAt: '2099-01-01T00:00:00Z',
    };
    expect(getNewerRecoverySnapshot(newerSaved)).toBeNull();

    const staleSaved = {
      ...olderProj,
      updatedAt: '2020-01-01T00:00:00Z',
    };
    expect(getNewerRecoverySnapshot(staleSaved)).not.toBeNull();

    const inv = await getStorageInventory({ runtimeStates: { 'clang-wasi': { cachedBytes: 1024 } } });
    expect(inv.managed.runtimeCachedBytes).toBe(1024);
    expect(formatBytes(1536)).toBe('1.5 KB');
  });

  it('renders ConnectivityStatusBar cleanly', () => {
    render(<ConnectivityStatusBar />);
    expect(screen.getByTestId('connectivity-indicator')).toBeInTheDocument();
  });
});
