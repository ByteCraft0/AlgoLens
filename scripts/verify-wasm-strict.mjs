#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createWasmRuntime } from '../src/algorithms/wasm/runtime.js';
import { executeWithWasmPilot } from '../src/algorithms/wasm/executionBridge.js';
import { compareNativeAndJsResult } from '../src/algorithms/wasm/resultNormalization.js';
import { createNodeWasmRuntimeOptions } from './wasmNodeLoader.mjs';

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

function referenceOracle(algorithmId, input) {
  switch (algorithmId) {
    case 'bubble-sort':
    case 'merge-sort':
      return { array: [...input.array].sort((a, b) => a - b) };
    case 'linear-search':
      return { index: input.array.indexOf(input.target) };
    case 'binary-search-iterative': {
      let lo = 0;
      let hi = input.array.length - 1;
      while (lo <= hi) {
        const mid = lo + ((hi - lo) >> 1);
        if (input.array[mid] === input.target) return { index: mid };
        if (input.array[mid] < input.target) lo = mid + 1;
        else hi = mid - 1;
      }
      return { index: -1 };
    }
    case 'move-zeroes': {
      const nonZero = input.array.filter((x) => x !== 0);
      while (nonZero.length < input.array.length) nonZero.push(0);
      return { array: nonZero };
    }
    case 'pair-with-target-sum': {
      let l = 0;
      let r = input.array.length - 1;
      while (l < r) {
        const s = input.array[l] + input.array[r];
        if (s === input.target) return { found: true, left: l, right: r };
        if (s < input.target) l += 1;
        else r -= 1;
      }
      return { found: false, left: -1, right: -1 };
    }
    case 'maximum-sum-subarray-k': {
      const { array, k } = input;
      if (k < 1 || k > array.length) return { found: false, start: 0, end: 0, sum: 0 };
      let sum = 0;
      for (let i = 0; i < k; i += 1) sum += array[i];
      let bestSum = sum;
      let bestStart = 0;
      for (let i = k; i < array.length; i += 1) {
        sum += array[i] - array[i - k];
        if (sum > bestSum) {
          bestSum = sum;
          bestStart = i - k + 1;
        }
      }
      return { found: true, start: bestStart, end: bestStart + k, sum: bestSum };
    }
    case 'sliding-window-maximum': {
      const { array, k } = input;
      if (k < 1 || k > array.length) return { found: false, items: [] };
      const items = [];
      for (let i = 0; i <= array.length - k; i += 1) {
        items.push(Math.max(...array.slice(i, i + k)));
      }
      return { found: items.length > 0, items };
    }
    case 'knuth-morris-pratt': {
      const { text, pattern } = input;
      if (pattern.length === 0) {
        return { matches: Array.from({ length: text.length + 1 }, (_, i) => i) };
      }
      const matches = [];
      for (let i = 0; i <= text.length - pattern.length; i += 1) {
        if (text.slice(i, i + pattern.length) === pattern) matches.push(i);
      }
      return { matches };
    }
    case 'manachers-algorithm': {
      const { text } = input;
      if (text.length === 0) return { found: false, start: 0, end: 0, length: 0 };
      let bestStart = 0;
      let bestLen = 1;
      for (let i = 0; i < text.length; i += 1) {
        for (let j = i + bestLen; j <= text.length; j += 1) {
          const sub = text.slice(i, j);
          if (sub === sub.split('').reverse().join('') && sub.length > bestLen) {
            bestLen = sub.length;
            bestStart = i;
          }
        }
      }
      return { found: true, start: bestStart, end: bestStart + bestLen, length: bestLen };
    }
    default:
      throw new Error(`No oracle for ${algorithmId}`);
  }
}

export async function verifyCompiledWasmParity(wasmDir = DEFAULT_WASM_DIR) {
  const runtime = createWasmRuntime(createNodeWasmRuntimeOptions(wasmDir));
  const initRes = await runtime.init();
  if (!initRes.ok || !initRes.instance) {
    throw new Error(
      `Compiled WASM runtime initialization failed: ${JSON.stringify(
        {
          wasmDir,
          runtimeSnapshot: runtime.getSnapshot(),
          error: initRes.error,
          errorDetails: initRes.errorDetails,
        },
        null,
        2
      )}`
    );
  }

  const fixtures = [
    ['bubble-sort', { array: [] }],
    ['bubble-sort', { array: [42] }],
    ['bubble-sort', { array: [5, -2, 0, 5, -9] }],
    ['merge-sort', { array: [10, 9, 8, -1, 0] }],
    ['linear-search', { array: [3, 3, 5], target: 3 }],
    ['linear-search', { array: [3, 5], target: 99 }],
    ['binary-search-iterative', { array: [-10, -3, 0, 4, 12], target: -3 }],
    ['binary-search-iterative', { array: [], target: 1 }],
    ['move-zeroes', { array: [0, 0, 1, 0, -5] }],
    ['pair-with-target-sum', { array: [-4, 1, 2, 7, 11], target: 9 }],
    ['pair-with-target-sum', { array: [1, 2, 3], target: 100 }],
    ['maximum-sum-subarray-k', { array: [2, 1, 5, 1, 3, 2], k: 3 }],
    ['sliding-window-maximum', { array: [2, 1, 5, 1, 3, 2], k: 3 }],
    ['knuth-morris-pratt', { text: 'aaaaa', pattern: 'aaa' }],
    ['knuth-morris-pratt', { text: 'abc', pattern: '' }],
    ['manachers-algorithm', { text: 'babad' }],
    ['manachers-algorithm', { text: 'abba' }],
  ];

  let passedCases = 0;
  for (let repeat = 0; repeat < 2; repeat += 1) {
    for (const [id, input] of fixtures) {
      const expected = referenceOracle(id, input);
      const res = await executeWithWasmPilot(id, input, {
        mode: 'wasm',
        runtime,
        jsExecute: () => expected,
      });
      const parity = compareNativeAndJsResult(id, res.nativeResult, expected);
      if (res.backendUsed !== 'wasm' || res.fallbackUsed || !parity.match || res.error !== null) {
        throw new Error(
          `Compiled WASM parity failure: ${JSON.stringify(
            {
              algorithmId: id,
              requestedMode: res.requestedMode,
              backendUsed: res.backendUsed,
              fallbackUsed: res.fallbackUsed,
              statusLabel: res.statusLabel,
              runtimeSnapshot: runtime.getSnapshot(),
              error: res.error,
              diagnostics: res.diagnostics,
              parity,
            },
            null,
            2
          )}`
        );
      }
      passedCases += 1;
    }
  }

  console.log(
    `[verify-wasm-strict] Compiled 10-pilot WASM parity PASSED (${passedCases} cases, ABI=0x${initRes.instance
      ._algolens_wasm_api_version()
      .toString(16)}).`
  );
}

async function main() {
  try {
    verifyWasmArtifacts(DEFAULT_WASM_DIR);
    await verifyCompiledWasmParity(DEFAULT_WASM_DIR);
  } catch (err) {
    console.error(`[verify-wasm-strict] ${err.message}`);
    if (err.stack) console.error(err.stack);
    process.exit(1);
  }

  const vitestEntry = path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');
  if (!fs.existsSync(vitestEntry)) {
    console.error(`[verify-wasm-strict] Missing local Vitest entry point: ${vitestEntry}`);
    process.exit(1);
  }

  const res = spawnSync(
    process.execPath,
    [
      vitestEntry,
      'run',
      'src/tests/wasmStrictVerifier.test.js',
      'src/tests/wasmExecution.test.js',
      'src/tests/wasmUiAndQa.test.jsx',
    ],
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
