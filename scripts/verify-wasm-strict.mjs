#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_WASM_DIR = path.join(ROOT, 'public', 'wasm');

const REQUIRED_FILES = [
  'algolens_wasm.js',
  'algolens_wasm.wasm',
  'manifest.json',
  'checksums.sha256',
];

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function isSha256Hex(value) {
  return typeof value === 'string' && /^[0-9a-f]{64}$/i.test(value);
}

export function verifyWasmArtifacts(wasmDir = DEFAULT_WASM_DIR) {
  for (const name of REQUIRED_FILES) {
    const full = path.join(wasmDir, name);
    if (!fs.existsSync(full)) {
      throw new Error(`Missing required WASM artifact: ${full}`);
    }
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(wasmDir, 'manifest.json'), 'utf8'));
  } catch (err) {
    throw new Error(`Malformed manifest.json: ${err.message}`);
  }

  if (!isSha256Hex(manifest?.wasmSha256) || !isSha256Hex(manifest?.jsSha256)) {
    throw new Error('manifest.json must contain valid 64-character hex wasmSha256 and jsSha256 fields.');
  }

  const actualWasmSha = sha256File(path.join(wasmDir, 'algolens_wasm.wasm'));
  const actualJsSha = sha256File(path.join(wasmDir, 'algolens_wasm.js'));

  if (manifest.wasmSha256.toLowerCase() !== actualWasmSha) {
    throw new Error(
      `SHA-256 mismatch for algolens_wasm.wasm: manifest=${manifest.wasmSha256} actual=${actualWasmSha}`
    );
  }
  if (manifest.jsSha256.toLowerCase() !== actualJsSha) {
    throw new Error(
      `SHA-256 mismatch for algolens_wasm.js: manifest=${manifest.jsSha256} actual=${actualJsSha}`
    );
  }

  const checksumsRaw = fs.readFileSync(path.join(wasmDir, 'checksums.sha256'), 'utf8');
  const lines = checksumsRaw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    throw new Error('checksums.sha256 is empty.');
  }

  const recorded = new Map();
  for (const line of lines) {
    const match = /^([0-9a-f]{64})\s+(\S+)$/i.exec(line);
    if (!match) {
      throw new Error(`Malformed line in checksums.sha256: "${line}"`);
    }
    const [, hash, file] = match;
    recorded.set(file, hash.toLowerCase());
  }

  if (recorded.get('algolens_wasm.wasm') !== actualWasmSha) {
    throw new Error(
      `checksums.sha256 mismatch for algolens_wasm.wasm: recorded=${recorded.get('algolens_wasm.wasm') || 'missing'} actual=${actualWasmSha}`
    );
  }
  if (recorded.get('algolens_wasm.js') !== actualJsSha) {
    throw new Error(
      `checksums.sha256 mismatch for algolens_wasm.js: recorded=${recorded.get('algolens_wasm.js') || 'missing'} actual=${actualJsSha}`
    );
  }

  return {
    manifest,
    wasmSha256: actualWasmSha,
    jsSha256: actualJsSha,
  };
}

function main() {
  try {
    verifyWasmArtifacts(DEFAULT_WASM_DIR);
  } catch (err) {
    console.error(`[verify-wasm-strict] ${err.message}`);
    process.exit(1);
  }

  const vitestEntry = path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');
  if (!fs.existsSync(vitestEntry)) {
    console.error(`[verify-wasm-strict] Missing local Vitest entry point: ${vitestEntry}`);
    process.exit(1);
  }

  const res = spawnSync(
    process.execPath,
    [vitestEntry, 'run', 'src/tests/wasmExecution.test.js', 'src/tests/wasmUiAndQa.test.jsx'],
    {
      cwd: ROOT,
      stdio: 'inherit',
      env: {
        ...process.env,
        ALGOLENS_REQUIRE_WASM: '1',
      },
      shell: false,
    }
  );

  if (res.error) {
    console.error(`[verify-wasm-strict] Failed to spawn Vitest: ${res.error.message}`);
    process.exit(1);
  }

  process.exit(res.status ?? 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
